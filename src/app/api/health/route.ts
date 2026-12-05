import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Estado de la plataforma: indica si la base de datos (Supabase) responde. */
export async function GET() {
  const started = Date.now();
  try {
    const { error } = await getSupabaseAdmin().from("settings").select("key").limit(1);
    if (error) throw error;
    return NextResponse.json({ ok: true, database: "ok", ms: Date.now() - started }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("health_database_error", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, database: "unreachable", ms: Date.now() - started }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
