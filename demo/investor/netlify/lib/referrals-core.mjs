// The demo's shared referral record, kept by the Netlify function below.
// Each player's account lives in their own browser; this is the one thing
// shared between phones: which friends joined with a code and how many cards
// they bought. The referrer's app reads it and pays 10% (₦50 a ₦500 card)
// into its own wallet. Demonstration only: no real money moves.

const CODE = /^[A-HJ-NP-Z2-9]{7}$/;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** Handles GET ?code=XXXXXXX (the referrer's totals) and POST {code, friend, cards} (a friend joined or bought). */
export async function handle(req, store) {
  if (req.method === "GET") {
    const code = new URL(req.url).searchParams.get("code")?.toUpperCase() ?? "";
    if (!CODE.test(code)) return json({ error: "Invalid code." }, 400);
    const r = (await store.get(code, { type: "json" })) ?? { friends: {}, cards: 0, events: [] };
    const friends = Object.values(r.friends);
    return json({ code, friends: friends.length, buyers: friends.filter((c) => c > 0).length, cards: r.cards, earnedKobo: r.cards * 5_000, events: r.events });
  }
  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
    const code = String(b?.code ?? "").toUpperCase(), friend = String(b?.friend ?? "").toUpperCase(), cards = Number(b?.cards ?? 0);
    if (!CODE.test(code) || !CODE.test(friend) || code === friend) return json({ error: "Invalid code." }, 400);
    if (!Number.isInteger(cards) || cards < 0 || cards > 10) return json({ error: "Invalid number of cards." }, 400);
    const r = (await store.get(code, { type: "json" })) ?? { friends: {}, cards: 0, events: [] };
    if (!(friend in r.friends) && Object.keys(r.friends).length >= 1000) return json({ error: "Too many friends for one demo code." }, 429);
    r.friends[friend] = (r.friends[friend] ?? 0) + cards;
    if (cards) { r.cards += cards; r.events = [{ cards, at: Date.now() }, ...r.events].slice(0, 50); }
    await store.setJSON(code, r);
    return json({ ok: true });
  }
  return json({ error: "Not allowed." }, 405);
}
