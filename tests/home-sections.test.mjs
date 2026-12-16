import assert from "node:assert/strict";
import { test } from "node:test";
import { loadHomeSections } from "../lib/page-data/home-sections.mjs";

test("news releases the dashboard and late sections reuse their original request", async () => {
  const news = Promise.withResolvers();
  const reads = Promise.withResolvers();
  const calls = [];
  const dashboard = loadHomeSections(async (section) => {
    calls.push(section);
    if (section === "market-news") return news.promise;
    if (section === "must-reads") return reads.promise;
    return [{ section }];
  });

  assert.equal(calls.length, 7);
  assert.equal(new Set(calls).size, calls.length);
  news.resolve([{ id: 1 }]);
  const { posts, ready, pending } = await dashboard;
  assert.deepEqual(posts, [{ id: 1 }]);
  assert.deepEqual(ready.ipo, [{ section: "ipo" }]);
  assert.deepEqual(Object.keys(pending), ["must-reads"]);
  reads.resolve([{ id: 2 }]);
  assert.deepEqual(await pending["must-reads"], [{ id: 2 }]);
  assert.equal(ready["must-reads"], undefined);
  assert.equal(calls.length, 7);
});

test("a late failed section resolves to a retryable value without breaking the stream", async () => {
  const quotes = Promise.withResolvers();
  const { posts, pending } = await loadHomeSections(async (section) => {
    if (section === "market-indices") return quotes.promise;
    return [];
  });
  quotes.reject(new Error("feed offline"));
  assert.deepEqual(posts, []);
  assert.equal(await pending["market-indices"], null);
});
