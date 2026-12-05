import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { fetchWithTimeout } from "@/lib/supabase-fetch";

/**
 * Refresca la sesión de Supabase (cookies) en cada página.
 * - Sin cookies de sesión (visitantes) no se llama a Supabase: la página carga directo.
 * - Si Supabase tarda o no responde, se sigue sin refrescar en vez de bloquear la página.
 * La autorización siempre se valida de nuevo en el servidor con auth.getUser.
 */
export async function middleware(request: NextRequest) {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url || !key) return NextResponse.next({request});
  if(!request.cookies.getAll().some(c=>c.name.startsWith("sb-")&&c.name.includes("auth-token")))return NextResponse.next({request});
  let response=NextResponse.next({request});
  const supabase=createServerClient(url,key,{
    global:{fetch:fetchWithTimeout(3000)},
    cookies:{
      getAll(){return request.cookies.getAll();},
      setAll(items: Array<{ name: string; value: string; options?: any }>){
        items.forEach(({name,value})=>request.cookies.set(name,value));
        response=NextResponse.next({request});
        items.forEach(({name,value,options})=>response.cookies.set(name,value,options));
      }
    }
  });
  try{await supabase.auth.getUser();}catch{/* Supabase no disponible: la página sigue sin refrescar la sesión */}
  return response;
}

export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|api/health|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico)$).*)"]};
