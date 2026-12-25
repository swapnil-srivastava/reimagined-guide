import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { registerHooks } from "node:module";

// The app imports without file endings, which Node doesn't resolve by itself
registerHooks({
  resolve: (name, context, next) => next(/^\.{1,2}\//.test(name) && !/\.ts$/.test(name) ? `${name}.ts` : name, context),
});
const { isDraft, legalLang, readBusiness } = await import("./index.ts");
const { NECESSARY } = await import("./storage.ts");
const { impressum } = await import("./pages/impressum.ts");
const { privacy } = await import("./pages/privacy.ts");
const { cookies } = await import("./pages/cookies.ts");
const { terms } = await import("./pages/terms.ts");
const { withdrawal } = await import("./pages/withdrawal.ts");
const { refunds } = await import("./pages/refunds.ts");
const { credits } = await import("./pages/credits.ts");

const pages = { impressum, privacy, cookies, terms, withdrawal, refunds, credits };
const LANGS = ["de", "en", "fr", "hi"] as const;
const env = { LEGAL_NAME: "Test Name", LEGAL_ADDRESS: "Test Street 1", LEGAL_EMAIL: "test@example.com", LEGAL_PHONE: "+49 1" };

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /(?<!\.test)\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []
  );
}

test("each site language gets its own text, unknown ones English", () => {
  for (const lang of LANGS) assert.equal(legalLang(`${lang}-XX`), lang);
  for (const locale of ["es-ES", undefined]) assert.equal(legalLang(locale), "en");
});

test("missing details are visible placeholders, given ones are used", () => {
  for (const lang of LANGS) assert.ok(isDraft(refunds(lang, readBusiness(lang, {}))), lang);
  for (const lang of LANGS) assert.ok(!isDraft(refunds(lang, readBusiness(lang, env))), lang);
  assert.match(readBusiness("en", {}).name, /^\[PLACEHOLDER: /);
  const text = JSON.stringify(impressum("de", readBusiness("de", env)));
  for (const value of Object.values(env)) assert.ok(text.includes(value));
  assert.ok(!text.includes("Umsatzsteuer-Identifikationsnummer"), "no tax ID line without a tax ID");
});

test("all languages have the same sections, tables, lists and open details", () => {
  for (const [name, source] of Object.entries(pages)) {
    const shape = (lang: (typeof LANGS)[number]) =>
      source(lang, readBusiness(lang, env)).sections.map((s) =>
        s.body.map((b) => (typeof b === "string" ? "p" : "table" in b ? `table ${b.table.rows.length}x${b.table.head.length}` : "list" in b ? `list ${b.list.length}` : "h3"))
      );
    const open = (lang: (typeof LANGS)[number]) =>
      JSON.stringify(source(lang, readBusiness(lang, {}))).match(/\[(PLATZHALTER:|PLACEHOLDER:|À COMPLÉTER :|भरना बाकी:)/g)?.length;
    for (const lang of LANGS) {
      assert.deepEqual(shape(lang), shape("de"), `${name} ${lang}`);
      assert.equal(open(lang), open("de"), `placeholders in ${name} ${lang}`);
    }
  }
});

test("every link on a legal page leads to a page or file of the site", () => {
  for (const source of Object.values(pages)) {
    for (const lang of LANGS) {
      const text = JSON.stringify(source(lang, readBusiness(lang, env)));
      for (const [, path] of text.matchAll(/\]\((\/[^)#]+)(?:#[^)]*)?\)/g)) {
        assert.ok([`pages${path}.tsx`, `pages${path}/index.tsx`, `public${path}`].some((f) => existsSync(f)), path);
      }
    }
  }
});

test("the cookie page lists every storage key the code uses", () => {
  const listed = new Set(NECESSARY.map((i) => i.name));
  for (const file of ["lib", "components", "pages"].flatMap(files)) {
    const code = readFileSync(file, "utf8");
    for (const [, arg] of code.matchAll(/(?:local|session)Storage\.setItem\(\s*([^,]+),/g)) {
      const literal = /^["'`](.+)["'`]$/.exec(arg)?.[1];
      const key = literal ?? new RegExp(`const ${arg}\\s*=\\s*["'](.+?)["']`).exec(code)?.[1];
      assert.ok(key && listed.has(key), `${file}: ${key ?? arg}`);
    }
  }
});
