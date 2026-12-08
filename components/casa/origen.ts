const FORMATO_VIDEO = /^[a-z0-9-]{1,40}$/i;

function hostDe(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * De qué video (o sitio) llegó la persona. Prioridad: `?v=<id>` válido (cada video enlaza con su id),
 * luego el dominio del referente sin `www.` (si es el del propio sitio, "directo"), y si no hay nada, "directo". Nunca lanza.
 */
export function origenDe(url: string, referente: string): string {
  try {
    const v = new URL(url).searchParams.get("v");
    if (v !== null && FORMATO_VIDEO.test(v)) return v.toLowerCase();
  } catch {
    // URL inválida: se sigue con el referente
  }
  try {
    if (referente) {
      const host = new URL(referente).hostname.replace(/^www\./, "");
      // Navegar dentro del propio sitio no es un origen.
      if (host && host === hostDe(url)) return "directo";
      if (host) return host;
    }
  } catch {
    // referente inválido: directo
  }
  return "directo";
}

const CLAVE_ORIGEN = "cdc.origen";

/** Guarda el origen de la visita al abrir la primera página de la pestaña; no pisa uno ya guardado. Nunca lanza. */
export function guardarOrigen(url: string, referente: string): void {
  try {
    if (sessionStorage.getItem(CLAVE_ORIGEN) === null) {
      sessionStorage.setItem(CLAVE_ORIGEN, origenDe(url, referente));
    }
  } catch {
    // sin sessionStorage: se calcula al vuelo
  }
}

/** El origen guardado al llegar, o el calculado ahora si no hay. Nunca lanza. */
export function origenGuardado(url: string, referente: string): string {
  try {
    const guardado = sessionStorage.getItem(CLAVE_ORIGEN);
    if (guardado) return guardado;
  } catch {
    // sin sessionStorage
  }
  return origenDe(url, referente);
}
