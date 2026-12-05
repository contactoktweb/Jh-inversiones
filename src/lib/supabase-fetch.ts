// fetch con tiempo límite para el cliente de Supabase: si Supabase no responde (proyecto pausado,
// caída de red), la petición se corta en lugar de dejar la página esperando hasta que Vercel la cancele.
export function fetchWithTimeout(ms: number): typeof fetch {
  return (input, init) => {
    const timeout = AbortSignal.timeout(ms);
    const signal = init?.signal && typeof AbortSignal.any === "function" ? AbortSignal.any([init.signal, timeout]) : init?.signal ?? timeout;
    return fetch(input, { ...init, signal });
  };
}
