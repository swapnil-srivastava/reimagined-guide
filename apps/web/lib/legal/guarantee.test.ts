import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { guaranteeNotice, withGuaranteeNotice, withGuaranteeText } from "./guarantee.ts";

test("each site language has a notice picture and its own EU link", () => {
  for (const [locale, lang] of [["de-DE", "de"], ["en-US", "en"], ["fr-FR", "fr"], ["hi-IN", "en"], [undefined, "en"]] as const) {
    const notice = guaranteeNotice(locale);
    assert.equal(notice.lang, lang);
    assert.ok(existsSync(new URL(`../../public${notice.image}`, import.meta.url)), notice.image);
    assert.match(notice.href, /^https:\/\/europa\.eu\/youreurope\//);
  }
});

test("only confirmations with goods get the notice", () => {
  const html = "<html><body><p>€5 $& $1</p></body></html>";
  const out = withGuaranteeNotice(html, true, "https://example.com");
  assert.ok(out.startsWith("<html><body><p>€5 $& $1</p><div") && out.endsWith("</div></body></html>"));
  assert.match(out, /src="https:\/\/example\.com\/guarantee\/notice-en\.png"/);
  assert.equal(withGuaranteeNotice(html, false, "https://example.com"), html);
  assert.equal(withGuaranteeText("Hi", false), "Hi");
  assert.match(withGuaranteeText("Hi", true), /europa\.eu\/youreurope\/guarantees/);
});
