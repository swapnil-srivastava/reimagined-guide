// Checks in a real browser that nothing from another company loads before the
// visitor agrees. Start the site first, then run it from apps/web:
//   pnpm test:consent                       (http://localhost:3000)
//   BASE_URL=https://… pnpm test:consent    (a preview)
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:3000";
// The site itself and the providers it can't work without
const OWN = [new URL(BASE).host, /\.supabase\.co$/, /\.ingest(\.\w+)?\.sentry\.io$/, /^localhost(:\d+)?$/];
const own = (host) => OWN.some((o) => (typeof o === "string" ? o === host : o.test(host)));

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function visitor() {
  const context = await browser.newContext({ locale: "en-US" });
  // Answer outside requests here: only the attempt matters
  const outside = new Set();
  await context.route((url) => /^https?:$/.test(url.protocol) && !own(url.host), (route) => {
    outside.add(new URL(route.request().url()).host);
    return route.fulfill({ status: 200, contentType: "text/html", body: "" });
  });
  const page = await context.newPage();
  const open = async (path) => {
    await page.goto(BASE + path, { waitUntil: "load" });
    await page.getByRole("button", { name: "Manage Cookie Preferences" }).waitFor();
    await page.waitForTimeout(1500);
  };
  const saved = () => page.evaluate(() => localStorage.getItem("consent"));
  const banner = page.getByRole("dialog", { name: "Your privacy" });
  return { context, page, open, outside, saved, banner };
}

test("before a choice: no outside requests, nothing saved, banner returns", async () => {
  const v = await visitor();
  for (const path of ["/", "/links", "/play", "/cancel", "/does-not-exist", "/privacy-policy", "/impressum", "/withdrawal"]) {
    await v.open(path);
    await v.banner.waitFor({ timeout: 10000 }).catch(() => assert.fail(`no banner on ${path}`));
  }
  await v.page.getByRole("button", { name: "Manage Cookie Preferences" }).click();
  assert.ok(!(await v.banner.isVisible()), "closed without a choice");
  assert.deepEqual([...v.outside], []);
  assert.equal(await v.saved(), null);
  assert.equal(await v.page.evaluate(() => localStorage.getItem("cookie_consent")), null);
  await v.open("/play");
  await v.banner.waitFor({ timeout: 10000 });
  await v.context.close();
});

test("after Reject: still no outside requests, and no banner", async () => {
  const v = await visitor();
  await v.open("/play");
  await v.banner.getByRole("button", { name: "Reject all" }).click();
  assert.equal(JSON.parse(await v.saved()).media, false);
  for (const path of ["/play", "/cancel"]) {
    await v.open(path);
    assert.ok(!(await v.banner.isVisible()));
  }
  assert.deepEqual([...v.outside], []);
  await v.context.close();
});

test("after Accept media loads, and it stops when the choice is changed", async () => {
  const v = await visitor();
  await v.open("/cancel");
  await Promise.all([
    v.page.waitForRequest(/giphy\.com/),
    v.banner.getByRole("button", { name: "Accept all" }).click(),
  ]);

  await v.page.getByRole("button", { name: "Manage Cookie Preferences" }).click();
  await v.banner.getByRole("checkbox", { name: /External media/ }).uncheck();
  await v.banner.getByRole("button", { name: "Save selection" }).click();
  await v.page.locator("iframe[src*='giphy.com']").waitFor({ state: "detached" });

  v.outside.clear();
  await v.open("/cancel");
  assert.deepEqual([...v.outside], []);
  await v.context.close();
});

test("loading one item does not agree to the rest", async () => {
  const v = await visitor();
  await v.open("/cancel");
  await v.page.getByRole("button", { name: "Load from Giphy" }).click();
  await v.page.locator("iframe[src*='giphy.com']").waitFor();
  assert.equal(await v.saved(), null);
  await v.context.close();
});

test("the settings page saves a choice without the banner on top", async () => {
  const v = await visitor();
  await v.open("/user-preferences");
  assert.ok(!(await v.banner.isVisible()));
  await v.page.getByRole("checkbox", { name: /External media/ }).check();
  await v.page.getByRole("button", { name: "Save selection" }).click();
  assert.equal(JSON.parse(await v.saved()).media, true);
  await v.context.close();
});
