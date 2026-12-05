"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Gift, KeyRound, Mail, TriangleAlert } from "lucide-react";
import Logo from "./logo";
import { getSupabaseBrowser } from "@/lib/client/supabase";
import { hasSupabaseConfig } from "@/lib/config";
import { normalizeReferralCode, REFERRAL_STORAGE_KEY } from "@/lib/referrals";

type Mode = "login" | "signup" | "forgot";
const safeNext = (value: string | null) => value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : null;

function InnerForm() {
  const params = useSearchParams();
  const router = useRouter();
  const refParam = normalizeReferralCode(params.get("ref"));
  const [mode,setMode] = useState<Mode>(refParam?"signup":"login");
  const [referral,setReferral] = useState(refParam||"");
  // El código de un enlace de invitación (?ref=) se recuerda aunque la persona navegue antes de registrarse.
  useEffect(()=>{
    try{
      if(refParam){localStorage.setItem(REFERRAL_STORAGE_KEY,refParam);return;}
      const saved=normalizeReferralCode(localStorage.getItem(REFERRAL_STORAGE_KEY));
      if(saved)setReferral(r=>r||saved);
    }catch{/* sin almacenamiento local */}
  },[refParam]);
  const [email,setEmail] = useState(""); const [password,setPassword] = useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState(params.get("error")?"El enlace no es válido o ya expiró. Si confirmaste tu cuenta, inicia sesión; si querías cambiar tu contraseña, pide un enlace nuevo.":"");
  const [error,setError]=useState(Boolean(params.get("error")));
  const next = safeNext(params.get("next"));
  const signup = mode==="signup";

  // Registro y recuperación pasan por el servidor: los correos salen por la API de Resend, no por Supabase.
  async function postAuth(path: string, body: Record<string,string>) {
    const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data=await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error||"No se pudo completar la operación.");
    return data as {confirm?: boolean};
  }

  async function submit(e:React.FormEvent){
    e.preventDefault();setBusy(true);setMessage("");setError(false);
    try {
      const supabase=getSupabaseBrowser();
      if(!supabase) throw new Error("El acceso aún no está configurado: faltan las claves de Supabase.");
      if(mode==="forgot"){
        await postAuth("/api/auth/recover",{email});
        setMessage("Si el correo está registrado, te enviamos un enlace para crear una nueva contraseña.");
        return;
      }
      if(signup){
        const result=await postAuth("/api/auth/signup",{email,password,referralCode:referral.trim()});
        try{localStorage.removeItem(REFERRAL_STORAGE_KEY);}catch{/* sin almacenamiento local */}
        if(result.confirm){setMessage("Cuenta creada. Revisa tu correo y confirma tu cuenta para entrar.");setMode("login");return;}
      }
      const {data,error: authError}=await supabase.auth.signInWithPassword({email,password});
      if(authError) throw new Error(authError.message==="Invalid login credentials"?"Correo o contraseña incorrectos.":authError.message==="Email not confirmed"?"Confirma tu correo antes de iniciar sesión.":authError.message);
      // El rol viene de la cuenta (profiles.role o ADMIN_EMAILS): /dashboard lleva al administrador a /admin.
      const {data: profile}=await supabase.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
      router.push(profile?.role==="admin"?(next?.startsWith("/admin")?next:"/admin"):next||"/dashboard");
      router.refresh();
    }catch(e){
      const text=e instanceof Error?e.message:"";
      // Sin conexión con el servidor de cuentas (red caída o servicio en mantenimiento).
      const offline=/fetch|network|timed? ?out|abort|load failed/i.test(text);
      setMessage(offline?"No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo en unos minutos.":text||"No se pudo completar la operación.");setError(true)
    }
    finally{setBusy(false)}
  }

  const title=mode==="forgot"?"Recupera tu acceso.":signup?"Crea tu cuenta.":"Bienvenido de nuevo.";
  return <div className="auth-layout"><aside className="auth-left"><Logo/><div className="auth-quote"><span className="auth-tag">INVIERTE EN DÓLARES</span><h1>Tu espacio.<br/>Tu visión.<br/><span>Tu movimiento.</span></h1><p>Consulta tu inversión, tus ganancias diarias y el plazo mínimo de un mes desde un solo lugar.</p></div><div className="auth-left-footer">JH INVERSIONES / TU PRÓXIMO PASO</div></aside>
  <main className="auth-right"><div className="auth-form"><Link className="auth-back" href="/"><ArrowLeft size={16}/> Volver al inicio</Link>
    {!hasSupabaseConfig&&<div className="auth-config-warning" role="alert"><TriangleAlert size={18}/><span>Falta configurar Supabase: agrega <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en las variables de entorno.</span></div>}
    <h2>{title}</h2>
    <p>{mode==="forgot"?"Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña.":signup?"Crea tu cuenta para invertir y seguir tus ganancias día a día.":"Entra con tu correo y contraseña. Te llevamos a tu panel según tu cuenta."}</p>
    <form onSubmit={submit}>
      <label htmlFor="email">Correo electrónico</label>
      <div className="auth-input-shell"><Mail size={19}/><input required id="email" autoComplete="email" type="email" placeholder="tu@correo.com" value={email} onChange={e=>setEmail(e.target.value)} /></div>
      {mode!=="forgot"&&<><label htmlFor="password">Contraseña</label>
      <div className="auth-input-shell"><KeyRound size={19}/><input required id="password" minLength={8} autoComplete={signup?"new-password":"current-password"} type="password" placeholder={signup?"Mínimo 8 caracteres":"••••••••"} value={password} onChange={e=>setPassword(e.target.value)} /></div></>}
      {signup&&<><label htmlFor="referral">Código de referido (opcional)</label>
      <div className="auth-input-shell"><Gift size={19}/><input id="referral" autoComplete="off" maxLength={16} placeholder="Ej.: JH4F9A2C" value={referral} onChange={e=>setReferral(e.target.value.toUpperCase())} /></div></>}
      <button className="auth-submit" disabled={busy} type="submit">{busy?"Procesando…":mode==="forgot"?"Enviar enlace":signup?"Crear cuenta":"Iniciar sesión"}<ArrowRight size={19}/></button>
      {message&&<div className={`auth-message ${error?"error":""}`} role="status">{message}</div>}
    </form>
    <div className="auth-links">
      {mode==="login"&&<button type="button" className="auth-switch" onClick={()=>{setMode("forgot");setMessage("")}}>¿Olvidaste tu contraseña?</button>}
      {mode==="forgot"&&<button type="button" className="auth-switch" onClick={()=>{setMode("login");setMessage("")}}>Volver a iniciar sesión</button>}
      {mode!=="forgot"&&<button type="button" className="auth-switch" onClick={()=>{setMode(signup?"login":"signup");setMessage("")}}>{signup?"¿Ya tienes cuenta? Inicia sesión":"¿No tienes cuenta? Regístrate"}</button>}
    </div>
  </div></main></div>;
}

export default function LoginForm(){ return <InnerForm/>; }
