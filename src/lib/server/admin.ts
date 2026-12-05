import "server-only";
import { createClient } from "@supabase/supabase-js";
import { fetchWithTimeout } from "@/lib/supabase-fetch";

export function getSupabaseAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Faltan credenciales del servidor de Supabase.");
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetchWithTimeout(8000) } }
  );
}
