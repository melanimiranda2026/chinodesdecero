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
