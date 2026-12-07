/**
 * Cifras del panel a partir de las filas de `eventos`. Función pura: la página trae las filas y esto
 * solo cuenta. Nunca devuelve filas sueltas, solo agregados.
 */
import { tramoDe, type Tramo } from "@/components/casa/recuerdo/elegir";

export type Periodo = "7d" | "30d" | "todo";

const DIA_MS = 24 * 60 * 60 * 1000;

/** El panel no cuenta nada antes de esta fecha: lo anterior mezcla las pruebas de la dueña. 8 dic. 2026, hora de Chile. */
export const INICIO_LIMPIO = new Date("2026-12-08T00:00:00-03:00");

/** Desde cuándo leer eventos para el período, nunca antes de `inicio`; null = sin límite. */
export function desdeDe(periodo: Periodo, ahora: Date, inicio: Date | null = INICIO_LIMPIO): Date | null {
  const dias = periodo === "7d" ? 7 : periodo === "30d" ? 30 : null;
  const desde = dias === null ? null : new Date(ahora.getTime() - dias * DIA_MS);
  if (!inicio) return desde;
  return desde && desde > inicio ? desde : inicio;
}

export interface FilaEvento {
  sesion: string;
  nombre: string;
  datos: Record<string, unknown> | null;
  creado: string;
}

export interface Cifra {
  casos: number;
  /** 0-100; null si no hay casos. */
  porcentaje: number | null;
  /** Menos de 30 casos: el porcentaje todavía no dice mucho. */
  pocosDatos: boolean;
}

export type Paso = "entrar" | "tocar_objeto" | "living_completo" | "dejar_correo";

export interface Panel {
  usuarios: {
    entraron: number;
    tocaron: number;
    porOrigen: { origen: string; entraron: number; tocaron: number }[];
  };
  /** `pocosDatos`: el paso anterior (la base del porcentaje) tiene menos de 30 sesiones; false en el primer paso. */
  embudo: { paso: Paso; sesiones: number; pasa: number | null; pocosDatos: boolean }[];
  aprendizaje: Record<Tramo, Cifra>;
  disposicion: { avisame: number; correos: number };
}

/** Nombres que la página debe leer de `eventos` (el resto no se usa). */
export const EVENTOS_PANEL = [
  "entrar",
  "tocar_objeto",
  "ficha_ganada",
  "cuarto_completo",
  "dejar_correo",
  "recuerdo_respuesta",
  // aún no existe: se cuenta igual para que aparezca cuando se emita
  "avisame_casa_te",
] as const;

const MINIMO_CASOS = 30;
const SIN_DATO = "sin dato";

function cifra(casos: number, aciertos: number): Cifra {
  return {
    casos,
    porcentaje: casos === 0 ? null : (aciertos / casos) * 100,
    pocosDatos: casos < MINIMO_CASOS,
  };
}

export function calcularPanel(filas: FilaEvento[]): Panel {
  // Se ordena por fecha para que el origen de una sesión sea el de su primer `entrar`.
  const ordenadas = [...filas].sort((a, b) => a.creado.localeCompare(b.creado));

  const origenDe = new Map<string, string>(); // sesiones que entraron → origen
  const tocaron = new Set<string>();
  const livingCompleto = new Set<string>();
  const correos = new Set<string>();
  const respuestas: Record<Tramo, { casos: number; aciertos: number }> = {
    1: { casos: 0, aciertos: 0 },
    3: { casos: 0, aciertos: 0 },
    7: { casos: 0, aciertos: 0 },
  };
  let avisame = 0;

  for (const f of ordenadas) {
    const d = f.datos ?? {};
    switch (f.nombre) {
      case "entrar":
        if (!origenDe.has(f.sesion)) {
          const origen = typeof d.origen === "string" && d.origen.trim() !== "" ? d.origen : SIN_DATO;
          origenDe.set(f.sesion, origen);
        }
        break;
      // En la cocina tocar emite `tocar_objeto`; en el living, tocar gana la ficha y emite `ficha_ganada`.
      case "tocar_objeto":
      case "ficha_ganada":
        tocaron.add(f.sesion);
        break;
      case "cuarto_completo":
        if (d.cuarto === "living") livingCompleto.add(f.sesion);
        break;
      case "dejar_correo":
        correos.add(f.sesion);
        break;
      case "recuerdo_respuesta": {
        const tramo = typeof d.dias === "number" ? tramoDe(d.dias) : null;
        if (tramo === null) break;
        respuestas[tramo].casos++;
        if (d.acierto === true) respuestas[tramo].aciertos++;
        break;
      }
      case "avisame_casa_te":
        avisame++;
        break;
    }
  }

  const grupos = new Map<string, { origen: string; entraron: number; tocaron: number }>();
  for (const [sesion, origen] of origenDe) {
    const g = grupos.get(origen) ?? { origen, entraron: 0, tocaron: 0 };
    g.entraron++;
    if (tocaron.has(sesion)) g.tocaron++;
    grupos.set(origen, g);
  }
  const porOrigen = [...grupos.values()].sort(
    (a, b) => b.entraron - a.entraron || Number(a.origen === SIN_DATO) - Number(b.origen === SIN_DATO) || a.origen.localeCompare(b.origen),
  );

  const pasos: [Paso, number][] = [
    ["entrar", origenDe.size],
    ["tocar_objeto", tocaron.size],
    ["living_completo", livingCompleto.size],
    ["dejar_correo", correos.size],
  ];
  const embudo = pasos.map(([paso, sesiones], i) => {
    if (i === 0) return { paso, sesiones, pasa: null, pocosDatos: false };
    const anterior = pasos[i - 1][1];
    return { paso, sesiones, pasa: anterior === 0 ? null : sesiones / anterior, pocosDatos: anterior < MINIMO_CASOS };
  });

  return {
    usuarios: { entraron: origenDe.size, tocaron: tocaron.size, porOrigen },
    embudo,
    aprendizaje: {
      1: cifra(respuestas[1].casos, respuestas[1].aciertos),
      3: cifra(respuestas[3].casos, respuestas[3].aciertos),
      7: cifra(respuestas[7].casos, respuestas[7].aciertos),
    },
    disposicion: { avisame, correos: correos.size },
  };
}
