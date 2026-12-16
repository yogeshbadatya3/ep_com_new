import { test } from "node:test";
import assert from "node:assert/strict";
import { createHomeNewsLoader } from "../lib/page-data/home-news.mjs";

test("overlapping public feed loads share one fetch with isolated results", async () => {
  let calls = 0;
  const latest = createHomeNewsLoader(async () => [{ id: ++calls }]);
  const mustReads = createHomeNewsLoader(async () => [{ id: "must-read" }]);
  const batch = await Promise.all(Array.from({ length: 300 }, () => latest()).concat(mustReads()));
  assert.equal(calls, 1);
  assert.deepEqual(batch.pop(), [{ id: "must-read" }]);
  batch[0][0].id = 100;
  assert.ok(batch.slice(1).every(([item]) => item.id === 1));
  assert.deepEqual(await latest(), [{ id: 2 }]);
});

test("failed and empty feed responses do not block fresh data", async () => {
  let calls = 0;
  const latest = createHomeNewsLoader(async () => {
    calls++;
    if (calls === 1) throw new Error("offline");
    return calls === 2 ? [] : [{ id: 3 }];
  });
  const results = await Promise.allSettled([latest(), latest()]);
  assert.ok(results.every((result) => result.reason.message === "offline"));
  assert.equal(calls, 1);
  assert.deepEqual(await latest(), []);
  assert.deepEqual(await latest(), [{ id: 3 }]);
});
