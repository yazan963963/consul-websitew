import { timingSafeEqual } from "node:crypto";
import { refreshDaftraInventory } from "@/lib/daftra-publication";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response(null, { status: 503 });
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response(null, { status: 401 });
  }
  try {
    const result = await refreshDaftraInventory();
    const ok = !result.errors && !result.unavailableStores && !result.conflicts;
    if (!ok) console.error("Daftra scheduled refresh incomplete", { errors: result.errors, sources: result.unavailableStores, conflicts: result.conflicts });
    return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("Daftra scheduled refresh failed");
    return new Response(null, { status: 503 });
  }
}
