import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as flush } from "node:timers/promises";
import { createStockSectionLoader } from "../app/(public)/share-price/[slug]/stock-section-loader.mjs";

function setup() {
  const calls = [];
  const rendered = [];
  const request = (url, { priority, signal }) => {
    const section = new URL(url, "http://localhost").searchParams.get("section");
    const { promise, resolve, reject } = Promise.withResolvers();
    calls.push({
      section,
      priority,
      signal,
      finish: () => resolve({ ok: true, json: async () => ({ data: section }) }),
      reject,
    });
    return promise;
  };
  const loader = createStockSectionLoader(
    5400,
    "INE467B01029",
    (id, data) => rendered.push([id, data]),
    request,
  );
  return { calls, loader, rendered };
}

test("a click starts the chosen statement before the viewport triggers other requests", async () => {
  const { loader, calls, rendered } = setup();
  loader.select("chart");
  assert.equal(calls.length, 0);
  loader.select("balance-sheet");
  loader.loadRemaining();
  loader.select("balance-sheet");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].section, "balance-sheet");
  assert.equal(calls[0].priority, "high");
  calls[0].finish();
  await flush();
  assert.deepEqual(rendered, [["balance-sheet", "balance-sheet"]]);
  assert.equal(calls[1].priority, "low");
  loader.select("balance-sheet");
  for (const call of calls.slice(1)) call.finish();
  await flush();
  assert.equal(calls.filter((call) => call.section === "balance-sheet").length, 1);
  loader.dispose();
});

test("a later click bypasses slow requests and a failed tab releases background work", async () => {
  const { loader, calls, rendered } = setup();
  loader.select("share-holdings");
  loader.select("company-details");
  assert.equal(calls[1].section, "company-details");
  assert.equal(calls[1].priority, "high");
  calls[0].finish();
  await flush();
  assert.equal(calls.length, 2);
  calls[1].reject(new Error("offline"));
  await flush();
  assert.deepEqual(rendered[1], ["company-details", null]);
  assert.equal(calls[2].priority, "low");
  loader.dispose();
});

test("manual scroll keeps capacity for clicks and leaving the stock stops pending updates", async () => {
  const { loader, calls, rendered } = setup();
  loader.loadRemaining();
  assert.equal(calls.length, 2);
  loader.select("mf-holdings");
  assert.equal(calls[2].section, "mf-holdings");
  assert.equal(calls[2].priority, "high");
  loader.dispose();
  for (const call of calls) {
    assert.ok(call.signal.aborted);
    call.finish();
  }
  await flush();
  assert.deepEqual(rendered, []);
  assert.equal(calls.length, 3);
});
