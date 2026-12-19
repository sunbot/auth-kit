import { JSDOM } from "jsdom";
import { strict as assert } from "node:assert";
import { setTimeout as delay } from "node:timers/promises";
const core = process.argv[2] === "core";
if (core) assert.throws(() => import.meta.resolve("firebase/auth"), { code: "ERR_MODULE_NOT_FOUND" });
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
  console.log(process.argv[2], "rendered", main.textContent);
} finally {
  root.unmount();
  dom.window.close();
}
