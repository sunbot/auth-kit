import { JSDOM } from "jsdom";
import { strict as assert } from "node:assert";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const [sdk, version] = process.argv.slice(2);
const core = sdk === "core";
const kit = JSON.parse(readFileSync("node_modules/@sunbot/auth-kit/package.json", "utf8"));
assert.equal(kit.version, version);
assert.equal(kit.private, true);
assert.equal(kit.peerDependenciesMeta.firebase.optional, true);
assert.equal(kit.peerDependencies.firebase, "^12.0.0 || 13.5.1");
const host = createRequire(import.meta.url);
const adapter = createRequire(import.meta.resolve("@sunbot/auth-kit/firebase"));
if (core) {
  for (const resolver of [host, adapter]) {
    assert.throws(() => resolver.resolve("firebase/auth"), { code: "MODULE_NOT_FOUND" });
  }
} else {
  assert.equal(host("firebase/package.json").version, sdk);
  assert.equal(adapter.resolve("firebase/auth"), host.resolve("firebase/auth"));
}
const dom = new JSDOM("<main></main>", { url: "http://localhost" });
globalThis.window = dom.window;
globalThis.document = window.document;
const { createRoot } = await import("react-dom/client");
const { app } = await import("./app.js");
const main = document.querySelector("main");
const root = createRoot(main);
try {
  root.render(app);
  const expected = core ? "demo" : "Sign in with Google";
  for (let i = 0; i < 100 && main.textContent !== expected; i++) await delay(20);
  assert.equal(main.textContent, expected);
  const button = main.querySelector("button");
  if (!core) {
    assert.equal(button?.textContent, expected);
    assert.equal(button.disabled, false);
    assert.equal(main.querySelector("h1"), null);
  }
  console.log(sdk, "rendered", main.textContent);
} finally {
  root.unmount();
  dom.window.close();
}
