import "server-only";

/**
 * Cuántas personas están aprendiendo chino con la vaca: seguidores de TikTok + suscriptores de YouTube.
 *
 * Se lee en vivo en el servidor y Next guarda la respuesta `CADA_SEGUNDOS` (la portada se regenera sola).
 * - TikTok no tiene API pública de seguidores: se lee `followerCount` de la página pública del perfil.
 * - YouTube: Data API v3 (`YOUTUBE_API_KEY` en el entorno). YouTube redondea a 3 cifras (1.234 → 1.230).
 * Si una red falla, se usa su número de `RESPALDO` (actualizarlo a mano de vez en cuando).
 */

/** Los @ de la marca (sin la arroba), confirmados por la dueña el 4 dic. 2026. */
export const CUENTAS = {
  tiktok: "chinoconlavaca",
  youtube: "chinoconlavaca",
};

/**
 * Último número conocido de cada red: se usa solo si la lectura en vivo falla.
 * PLACEHOLDER: 2000 en total mientras no haya lectura real (TikTok bloquea al servidor; falta YOUTUBE_API_KEY).
 */
export const RESPALDO = { tiktok: 2000, youtube: 0 };

export const CADA_SEGUNDOS = 6 * 60 * 60;

export type Aprendiendo = { total: number; tiktok: number; youtube: number };

/** Saca `followerCount` del HTML del perfil de TikTok (va en el JSON de rehidratación). */
export function leerSeguidoresTikTok(html: string): number | null {
  const m = html.match(/"followerCount"\s*:\s*(\d+)/);
  return m ? Number(m[1]) : null;
}

/** Saca `subscriberCount` de la respuesta de `youtube/v3/channels?part=statistics`. */
export function leerSuscriptoresYouTube(json: unknown): number | null {
  const items = (json as { items?: { statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean } }[] })?.items;
  const s = items?.[0]?.statistics;
  if (!s || s.hiddenSubscriberCount || s.subscriberCount == null) return null;
  const n = Number(s.subscriberCount);
  return Number.isFinite(n) ? n : null;
}

async function tiktok(): Promise<number | null> {
  if (!CUENTAS.tiktok) return null;
  try {
    const r = await fetch(`https://www.tiktok.com/@${CUENTAS.tiktok}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept-Language": "es-CL,es;q=0.9",
      },
      next: { revalidate: CADA_SEGUNDOS },
      signal: AbortSignal.timeout(8000),
    });
    return r.ok ? leerSeguidoresTikTok(await r.text()) : null;
  } catch {
    return null;
  }
}

async function youtube(): Promise<number | null> {
  const llave = process.env.YOUTUBE_API_KEY;
  if (!CUENTAS.youtube || !llave) return null;
  try {
    const url = new URL("https://www.googleapis.com/youtube/v3/channels");
    url.searchParams.set("part", "statistics");
    url.searchParams.set("forHandle", `@${CUENTAS.youtube}`);
    url.searchParams.set("key", llave);
    const r = await fetch(url, { next: { revalidate: CADA_SEGUNDOS }, signal: AbortSignal.timeout(8000) });
    return r.ok ? leerSuscriptoresYouTube(await r.json()) : null;
  } catch {
    return null;
  }
}

export async function contarAprendiendo(): Promise<Aprendiendo> {
  const [t, y] = await Promise.all([tiktok(), youtube()]);
  const n = { tiktok: t ?? RESPALDO.tiktok, youtube: y ?? RESPALDO.youtube };
  return { ...n, total: n.tiktok + n.youtube };
}
