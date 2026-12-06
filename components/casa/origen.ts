const FORMATO_VIDEO = /^[a-z0-9-]{1,40}$/i;

/**
 * De qué video (o sitio) llegó la persona. Prioridad: `?v=<id>` válido (cada video enlaza con su id),
 * luego el dominio del referente sin `www.`, y si no hay nada, "directo". Nunca lanza.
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
      if (host) return host;
    }
  } catch {
    // referente inválido: directo
  }
  return "directo";
}
