import { describe, expect, it } from "vitest";
import { avanceInicial, type Avance } from "@/components/casa/avance-validar";
import { LIVING } from "@/components/casa/living/cuarto";
import { fichaId } from "@/components/casa/motor/progreso";
import { elegirRecuerdo, tramoDe } from "@/components/casa/recuerdo/elegir";

const HOY = "2026-12-10";
const objeto = (id: string) => fichaId(LIVING.objetos.find((o) => o.id === id)!.nombre);
const SHAFA = objeto("shafa");
const TELE = objeto("dianshi");
const ZUO = fichaId(LIVING.acciones.find((a) => a.id === "zuo")!.verbo);

/** Avance con fichas ganadas en las fechas dadas. */
const con = (fechas: Record<string, string>, recuerdo: Avance["recuerdo"] = { hechos: [] }): Avance => ({
  ...avanceInicial(),
  fichas: Object.keys(fechas),
  fechasFichas: fechas,
  recuerdo,
});

describe("tramoDe", () => {
  it("devuelve el tramo según los días", () => {
    expect(tramoDe(0)).toBeNull();
    expect(tramoDe(-3)).toBeNull();
    expect(tramoDe(1)).toBe(1);
    expect(tramoDe(2)).toBe(1);
    expect(tramoDe(3)).toBe(3);
    expect(tramoDe(6)).toBe(3);
    expect(tramoDe(7)).toBe(7);
    expect(tramoDe(40)).toBe(7);
  });
});

describe("elegirRecuerdo", () => {
  it("no pregunta si ya se mostró hoy", () => {
    expect(elegirRecuerdo(con({ [SHAFA]: "2026-12-05" }, { ultimoDia: HOY, hechos: [] }), HOY)).toBeNull();
  });

  it("no pregunta por fichas de hoy, futuras o sin fecha", () => {
    expect(elegirRecuerdo(con({ [SHAFA]: HOY }), HOY)).toBeNull();
    expect(elegirRecuerdo(con({ [SHAFA]: "2026-12-20" }), HOY)).toBeNull();
    expect(elegirRecuerdo({ ...avanceInicial(), fichas: [SHAFA] }, HOY)).toBeNull();
  });

  it("asigna el tramo según los días desde que se ganó", () => {
    expect(elegirRecuerdo(con({ [SHAFA]: "2026-12-08" }), HOY)).toMatchObject({ ficha: SHAFA, dias: 2, tramo: 1 });
    expect(elegirRecuerdo(con({ [SHAFA]: "2026-12-06" }), HOY)).toMatchObject({ dias: 4, tramo: 3 });
    expect(elegirRecuerdo(con({ [SHAFA]: "2026-12-01" }), HOY)).toMatchObject({ dias: 9, tramo: 7 });
  });

  it("prefiere el tramo más alto", () => {
    const p = elegirRecuerdo(con({ [SHAFA]: "2026-12-08", [TELE]: "2026-12-01" }), HOY);
    expect(p?.ficha).toBe(TELE);
  });

  it("en el mismo tramo elige la más antigua", () => {
    const p = elegirRecuerdo(con({ [SHAFA]: "2026-12-07", [TELE]: "2026-12-06" }), HOY);
    expect(p?.ficha).toBe(TELE);
    expect(p?.tramo).toBe(3);
  });

  it("no repite un tramo ya preguntado", () => {
    expect(elegirRecuerdo(con({ [SHAFA]: "2026-12-01" }, { hechos: [`${SHAFA}@7`] }), HOY)).toBeNull();
    expect(elegirRecuerdo(con({ [SHAFA]: "2026-12-06" }, { hechos: [`${SHAFA}@1`] }), HOY)).toMatchObject({ tramo: 3 });
  });

  it("ignora las fichas de verbos", () => {
    expect(elegirRecuerdo(con({ [ZUO]: "2026-11-01" }), HOY)).toBeNull();
  });

  it("da 3 opciones distintas del living que incluyen la respuesta", () => {
    const p = elegirRecuerdo(con({ [SHAFA]: "2026-12-06" }), HOY, () => 0)!;
    const ids = LIVING.objetos.map((o) => o.id);
    expect(p.opciones).toHaveLength(3);
    expect(new Set(p.opciones).size).toBe(3);
    expect(p.opciones.every((o) => ids.includes(o))).toBe(true);
    expect(p.opciones).toContain("shafa");
  });

  it("es determinista con el mismo azar", () => {
    const a = con({ [SHAFA]: "2026-12-06" });
    expect(elegirRecuerdo(a, HOY, () => 0)).toEqual(elegirRecuerdo(a, HOY, () => 0));
  });
});
