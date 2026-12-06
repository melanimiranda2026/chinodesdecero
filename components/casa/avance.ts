import { crearClienteNavegador } from "@/lib/supabase/navegador";
import type { CuartoId } from "./motor/tipos";
import { avanceInicial, esObjeto, validarAvance, type Avance, type MedallaGuardada, MAX_ESCUCHADAS, unirPalabras, unirFichas } from "./avance-validar";

export {
  avanceInicial, avancePendiente, estadoValido, unirPalabras, unirFichas, validarAvance, MAX_ESCUCHADAS, MAX_AVANCE_PENDIENTE,
  type Avance, type MedallaGuardada,
} from "./avance-validar";

export const CLAVE_AVANCE = "cdc.avance.v1";
/** Aviso interno (misma pestaña) de que el avance guardado cambió fuera de la casa. */
export const EVENTO_AVANCE = "cdc:avance";

export function cargarAvance(): Avance {
  try {
    const crudo = localStorage.getItem(CLAVE_AVANCE);
    if (!crudo) return avanceInicial();
    return validarAvance(JSON.parse(crudo));
  } catch {
    return avanceInicial();
  }
}

export function guardarAvance(a: Avance): void {
  try {
    localStorage.setItem(CLAVE_AVANCE, JSON.stringify(a));
  } catch {
    /* sin almacenamiento: se juega igual */
  }
}

/** Pidió que le avisemos (marcó la casilla) en este navegador. Aparte del avance: nunca viaja al servidor. */
export const CLAVE_AVISO = "cdc.aviso.v1";

export interface DetalleAvance {
  correo?: string;
  /** Marcó la casilla de novedades. */
  avisar?: boolean;
}

const avisar = (detail: DetalleAvance) => {
  try {
    window.dispatchEvent(new CustomEvent<DetalleAvance>(EVENTO_AVANCE, { detail }));
  } catch {
    /* nada */
  }
};

/** Guarda el correo (si el disco deja) y avisa a la casa, que lo guarda en memoria. `avisar`: marcó la casilla. */
export function guardarCorreo(correo: string, conAviso = false): void {
  guardarAvance({ ...cargarAvance(), correo });
  if (conAviso) {
    try {
      localStorage.setItem(CLAVE_AVISO, "1");
    } catch {
      /* en memoria igual */
    }
  }
  avisar({ correo, avisar: conAviso });
}

/** true si en este navegador ya pidió que le avisemos. */
export function cargarAviso(): boolean {
  try {
    return localStorage.getItem(CLAVE_AVISO) === "1";
  } catch {
    return false;
  }
}

async function haySesion(): Promise<boolean> {
  try {
    const { data } = await crearClienteNavegador().auth.getSession();
    return !!data.session;
  } catch {
    return false; // sin variables en el navegador o sin red: no se sincroniza
  }
}

/** Sube el avance (sin el correo) si hay sesión. Nunca lanza; true si el servidor lo aceptó. */
export async function subirAvance(a: Avance): Promise<boolean> {
  try {
    if (!(await haySesion())) return false;
    const { correo: _correo, ...datos } = a;
    void _correo;
    const r = await fetch("/api/avance", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ datos }),
    });
    return r.ok;
  } catch {
    return false; // se reintenta en el próximo cambio
  }
}

export type ResultadoSync =
  | { tipo: "sin-sesion" }
  | { tipo: "fallo" }
  /** Gana el servidor (también en empate): hay que adoptarlo (con las palabras de ambos). `subir`: lo local aportó palabras que el servidor no tiene. */
  | { tipo: "remoto"; avance: Avance; subir: boolean }
  /** Gana lo local: el servidor está vacío o tiene menos escuchadas. `palabras`: unión de ambos lados. */
  | { tipo: "subir"; palabras: string[]; cuartos: Avance["cuartos"]; fichas: string[]; fechasFichas: Avance["fechasFichas"]; recuerdo: Avance["recuerdo"] };

/**
 * Compara con la cuenta SIN escribir nada. Solo `subir` autoriza a subir, y únicamente si el GET
 * salió bien y el servidor está vacío o el local tiene estrictamente más escuchadas.
 * `sucio`: hubo cambios reales aquí; si no los hubo, un servidor con datos nunca se pisa.
 */
export async function sincronizar(a: Avance, sucio = false): Promise<ResultadoSync> {
  try {
    if (!(await haySesion())) return { tipo: "sin-sesion" };
    const r = await fetch("/api/avance");
    if (!r.ok) return { tipo: "fallo" };
    const { datos } = (await r.json()) as { datos: unknown };
    if (!esObjeto(datos)) return { tipo: "subir", palabras: a.palabras, cuartos: a.cuartos, fichas: a.fichas, fechasFichas: a.fechasFichas, recuerdo: a.recuerdo }; // servidor vacío
    const remoto = validarAvance(datos);
    const palabras = unirPalabras(remoto.palabras, a.palabras);
    const cuartos = unirCuartos(remoto.cuartos, a.cuartos);
    const fichas = unirFichas(remoto.fichas, a.fichas);
    const fechasFichas = unirFechas(remoto.fechasFichas, a.fechasFichas);
    const recuerdo = unirRecuerdo(remoto.recuerdo, a.recuerdo);
    if (sucio && a.escuchadas.length > remoto.escuchadas.length) return { tipo: "subir", palabras, cuartos, fichas, fechasFichas, recuerdo };
    return {
      tipo: "remoto",
      avance: { ...remoto, palabras, cuartos, fichas, fechasFichas, recuerdo, correo: a.correo ?? remoto.correo },
      subir: palabras.length > remoto.palabras.length || fichas.length > remoto.fichas.length || creceCuartos(remoto.cuartos, cuartos) ||
        Object.keys(fechasFichas).length > Object.keys(remoto.fechasFichas).length || recuerdo.hechos.length > remoto.recuerdo.hechos.length,
    };
  } catch {
    return { tipo: "fallo" };
  }
}

const ORDEN: Record<MedallaGuardada, number> = { bronce: 1, plata: 2, oro: 3 };

/** true si la unión tiene algún objeto o logro que el remoto no tenía. */
function creceCuartos(remoto: Avance["cuartos"], union: Avance["cuartos"]): boolean {
  return (Object.keys(union) as CuartoId[]).some(
    (id) => union[id]!.tocados.length > (remoto[id]?.tocados.length ?? 0) || union[id]!.logros.length > (remoto[id]?.logros.length ?? 0),
  );
}

export function unirCuartos(remoto: Avance["cuartos"], local: Avance["cuartos"]): Avance["cuartos"] {
  const r: Avance["cuartos"] = {};
  for (const id of new Set([...Object.keys(remoto), ...Object.keys(local)]) as Set<CuartoId>) {
    const a = remoto[id];
    const b = local[id];
    r[id] = {
      tocados: [...new Set([...(a?.tocados ?? []), ...(b?.tocados ?? [])])],
      logros: [...new Set([...(a?.logros ?? []), ...(b?.logros ?? [])])],
    };
  }
  return r;
}

/** Fechas de fichas de ambos lados; si una ficha está en los dos, vale la más antigua (la que la ganó primero). */
export function unirFechas(a: Avance["fechasFichas"], b: Avance["fechasFichas"]): Avance["fechasFichas"] {
  const r = { ...a };
  for (const [id, f] of Object.entries(b)) if (!r[id] || f < r[id]) r[id] = f;
  return r;
}

const masReciente = (a?: string, b?: string) => (a && b ? (a > b ? a : b) : (a ?? b));

/** Recuerdo de ambos lados: `hechos` en unión y `ultimoDia` el más reciente. */
export function unirRecuerdo(a: Avance["recuerdo"], b: Avance["recuerdo"]): Avance["recuerdo"] {
  const ultimoDia = masReciente(a.ultimoDia, b.ultimoDia);
  return { hechos: [...new Set([...a.hechos, ...b.hechos])], ...(ultimoDia !== undefined && { ultimoDia }) };
}

/**
 * Une lo local con lo del servidor cuando hubo cambios locales durante el GET.
 * El estado de la cocina es del servidor salvo que el estado mismo haya cambiado aquí.
 */
export function fusionar(local: Avance, remoto: Avance, estadoCambio: boolean): Avance {
  const medallas: Avance["medallas"] = { ...remoto.medallas };
  for (const [k, m] of Object.entries(local.medallas)) {
    const r = medallas[k];
    if (m && (!r || ORDEN[m] > ORDEN[r])) medallas[k] = m;
  }
  const a: Avance = {
    estado: estadoCambio ? local.estado : remoto.estado,
    medallas,
    escuchadas: [...new Set([...remoto.escuchadas, ...local.escuchadas])].slice(0, MAX_ESCUCHADAS),
    palabras: unirPalabras(remoto.palabras, local.palabras),
    cuartos: unirCuartos(remoto.cuartos, local.cuartos),
    fichas: unirFichas(remoto.fichas, local.fichas),
    fechasFichas: unirFechas(remoto.fechasFichas, local.fechasFichas),
    recuerdo: unirRecuerdo(remoto.recuerdo, local.recuerdo),
  };
  const correo = local.correo ?? remoto.correo;
  if (correo) a.correo = correo;
  return a;
}
