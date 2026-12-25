// Writes public/third-party-notices.txt: every production package with its
// licence text. Run "pnpm notices" after changing dependencies.
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const licences = JSON.parse(execSync("pnpm licenses list --prod --json", { maxBuffer: 1e9 }));
const byText = new Map();
for (const [licence, packages] of Object.entries(licences)) {
  for (const { name, version, path: listed, homepage } of packages) {
    // pnpm lists paths under this app, but the workspace keeps packages at the root
    const path = listed?.replace(/^.*?\/node_modules\/\.pnpm\//, "../../node_modules/.pnpm/");
    const file = path && existsSync(path) && readdirSync(path).find((f) => /^(licen[cs]e|copying)/i.test(f));
    const text = file ? readFileSync(join(path, file), "utf8").replace(/\r\n/g, "\n").trim() : `No licence file in the package. Licence: ${licence}.`;
    const line = `${name}@${version} (${licence})${homepage ? ` ${homepage}` : ""}`;
    byText.set(text, [...(byText.get(text) ?? []), line]);
  }
}
const blocks = [...byText].map(([text, lines]) => `${lines.sort().join("\n")}\n\n${text}\n`).sort();
const rule = `\n${"-".repeat(72)}\n\n`;
writeFileSync("public/third-party-notices.txt", `Third-party software used by swapnilsrivastava.eu\n${rule}${blocks.join(rule)}`);
console.log(`${[...byText.values()].flat().length} packages`);
