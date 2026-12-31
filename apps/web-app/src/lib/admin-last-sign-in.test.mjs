import assert from "node:assert/strict";
import { test } from "node:test";
import { readAdminLastSignIns } from "./admin-last-sign-in.ts";

const record = (id, status, at) => ({ merchant_user_id: id, status, last_sign_in_at: at });
const client = data => ({ rpc: async () => ({ data, error: null }) });

test("returns only safe status and date, keeping missing and malformed rows unavailable", async () => {
  const result = await readAdminLastSignIns(client([
    { ...record("one", "available", "2026-10-25T12:34:00+01:00"), email: "private@example.test" },
    record("two", "never", null),
    record("three", "available", "bad-date"),
    record("duplicate", "unavailable", null),
    record("outside", "never", null),
  ]), ["one", "two", "three", "duplicate", "missing"]);
  assert.deepEqual([...result.values()], [{ status: "available", at: "2026-10-25T11:34:00.000Z" },
    { status: "never" }, ...Array.from({ length: 3 }, () => ({ status: "unavailable" }))]);
  assert.doesNotMatch(JSON.stringify([...result]), /outside|private/);
});

test("requests bounded batches of only the displayed IDs", async () => {
  const calls = [];
  const db = { rpc: async (name, args) => {
    assert.equal(name, "get_pilotage_last_sign_ins");
    calls.push(args.p_merchant_user_ids);
    return { data: args.p_merchant_user_ids.map(id => record(id, "never", null)), error: null };
  } };
  const expected = Array.from({ length: 501 }, (_, i) => String(i));
  const result = await readAdminLastSignIns(db, [...expected, "0"]);
  assert.deepEqual(calls, [expected.slice(0, 500), ["500"]]);
  assert.equal(result.size, 501);
  assert.deepEqual(result.get("500"), { status: "never" });
});

test("RPC errors, invalid payloads and incomplete batches produce unavailable statuses", async () => {
  for (const rpc of [
    async () => ({ error: new Error("private"), data: null }),
    async () => { throw new Error("private"); },
    async () => ({ data: { unexpected: true } }),
    async (_name, args) => args.p_merchant_user_ids.includes("500")
      ? { data: null, error: new Error("private") }
      : { data: [record("0", "never", null)] },
  ]) {
    const ids = Array.from({ length: 501 }, (_, i) => String(i));
    assert.deepEqual((await readAdminLastSignIns({ rpc }, ids)).get("0"), { status: "unavailable" });
  }
});

test("empty overview does not call Auth", async () => {
  assert.equal((await readAdminLastSignIns({}, [])).size, 0);
});
