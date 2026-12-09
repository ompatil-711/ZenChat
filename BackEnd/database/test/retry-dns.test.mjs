import test from "node:test";
import assert from "node:assert/strict";
import { retryDnsLookup } from "../dist/retry-dns.js";

test("retries transient DNS failures and then succeeds", async () => {
  let calls = 0;
  const retries = [];
  const result = await retryDnsLookup(async () => {
    if (++calls < 3) throw Object.assign(new Error("temporary DNS failure"), { code: "ENOTFOUND" });
    return "connected";
  }, (attempt, total) => retries.push([attempt, total]), [0, 0]);
  assert.equal(result, "connected");
  assert.equal(calls, 3);
  assert.deepEqual(retries, [[1, 3], [2, 3]]);
});

test("does not retry authentication failures or retry forever", async () => {
  let calls = 0;
  await assert.rejects(retryDnsLookup(async () => {
    calls++;
    throw Object.assign(new Error("authentication failed"), { code: "28P01" });
  }, () => {}, [0, 0]), { code: "28P01" });
  assert.equal(calls, 1);

  calls = 0;
  await assert.rejects(retryDnsLookup(async () => {
    calls++;
    throw Object.assign(new Error("DNS still unavailable"), { code: "EAI_AGAIN" });
  }, () => {}, [0, 0]), { code: "EAI_AGAIN" });
  assert.equal(calls, 3);
});
