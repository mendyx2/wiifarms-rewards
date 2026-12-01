import { getStore } from "@netlify/blobs";
import { handle } from "../lib/referrals-core.mjs";

export default async (req) => handle(req, getStore({ name: "demo-referrals", consistency: "strong" }));
export const config = { path: "/api/referrals" };
