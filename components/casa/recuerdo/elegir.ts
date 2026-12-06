/**
 * Pregunta diaria "¿te acuerdas?": elige qué ficha de objeto repasar hoy según cuántos días pasaron desde que
 * se ganó (tramos de 1, 3 y 7 días). Solo entran los sustantivos, porque cada uno tiene dibujo; los verbos
 * se suman cuando tengan el suyo.
 */
import type { Avance } from "../avance-validar";
import { diasEntre } from "../fecha";
import { LIVING } from "../living/cuarto";
import { fichaId } from "../motor/progreso";

export type Tramo = 1 | 3 | 7;

export interface Pregunta {
  /** Id de la ficha por la que se pregunta. */
  ficha: string;
  /** Días desde que se ganó. */
  dias: number;
  tramo: Tramo;
  /** 3 ids de objeto del living (uno es el de la ficha), ya barajados. */
  opciones: string[];
}

/** Tramo de repaso para los días transcurridos; null si aún no pasó un día. */
export function tramoDe(dias: number): Tramo | null {
  if (!(dias >= 1)) return null;
  if (dias >= 7) return 7;
  if (dias >= 3) return 3;
  return 1;
}

/** Ficha de cada objeto del living → su id de objeto. */
const OBJETO_DE_FICHA = new Map(LIVING.objetos.map((o) => [fichaId(o.nombre), o.id]));

/** Baraja una copia (Fisher-Yates) con `azar` en [0, 1). */
function barajar<T>(lista: T[], azar: () => number): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(azar() * (i + 1)));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function elegirRecuerdo(a: Avance, hoy: string, azar: () => number = Math.random): Pregunta | null {
  if (a.recuerdo.ultimoDia === hoy) return null;
  let mejor: Pregunta | null = null;
  for (const [ficha, fecha] of Object.entries(a.fechasFichas)) {
    if (!OBJETO_DE_FICHA.has(ficha)) continue;
    const dias = diasEntre(fecha, hoy);
    const tramo = tramoDe(dias);
    if (tramo === null || a.recuerdo.hechos.includes(`${ficha}@${tramo}`)) continue;
    if (!mejor || tramo > mejor.tramo || (tramo === mejor.tramo && dias > mejor.dias)) {
      mejor = { ficha, dias, tramo, opciones: [] };
    }
  }
  if (!mejor) return null;
  const correcta = OBJETO_DE_FICHA.get(mejor.ficha)!;
  const otros = barajar(LIVING.objetos.map((o) => o.id).filter((id) => id !== correcta), azar).slice(0, 2);
  mejor.opciones = barajar([correcta, ...otros], azar);
  return mejor;
}
