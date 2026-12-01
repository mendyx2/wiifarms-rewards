import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "./referrals-core.mjs";

const memoryStore = () => { const m = new Map(); return { get: async (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), setJSON: async (k, v) => { m.set(k, JSON.stringify(v)); } }; };
const call = async (s, method, body, q = "") => { const r = await handle(new Request("https://x/api/referrals" + q, { method, ...(body ? { body: JSON.stringify(body) } : {}) }), s); return [r.status, await r.json()]; };

test("friends join and buy; the referrer's totals add up; bad input is refused", async () => {
  const s = memoryStore();
  assert.deepEqual((await call(s, "GET", null, "?code=ABCDEFG"))[1], { code: "ABCDEFG", friends: 0, buyers: 0, cards: 0, earnedKobo: 0, events: [] });
  assert.equal((await call(s, "POST", { code: "ABCDEFG", friend: "HJKLMNP", cards: 0 }))[0], 200);
  assert.equal((await call(s, "POST", { code: "abcdefg", friend: "HJKLMNP", cards: 4 }))[0], 200);
  assert.equal((await call(s, "POST", { code: "ABCDEFG", friend: "QRSTUVW", cards: 0 }))[0], 200);
  const [, t] = await call(s, "GET", null, "?code=ABCDEFG");
  assert.deepEqual([t.friends, t.buyers, t.cards, t.earnedKobo], [2, 1, 4, 20_000]);
  assert.equal((await call(s, "POST", { code: "ABCDEFG", friend: "ABCDEFG", cards: 1 }))[0], 400, "not on one's own code");
  assert.equal((await call(s, "POST", { code: "ABCDEFG", friend: "HJKLMNP", cards: 11 }))[0], 400);
  assert.equal((await call(s, "POST", { code: "ABC", friend: "HJKLMNP", cards: 1 }))[0], 400);
  assert.equal((await call(s, "GET", null, "?code=<x>"))[0], 400);
  assert.equal((await call(s, "DELETE"))[0], 405);
});
