import { describe, expect, it } from "vitest";
import { COLORES_PALETA, defsGranja, entintar, GRANJA } from "../../scripts/iso/granja";

describe("granja-arte", () => {
  it("GRANJA usa solo colores de la paleta", () => {
    const hex: string[] = [];
    const recorrer = (v: unknown) => {
      if (typeof v === "string") hex.push(v);
      else if (v && typeof v === "object") Object.values(v).forEach(recorrer);
    };
    recorrer(GRANJA);
    expect(hex.length).toBeGreaterThan(10);
    for (const h of hex) expect(COLORES_PALETA).toContain(h.toUpperCase());
    expect(GRANJA.tinta).toBe("#44120A");
    expect(GRANJA.mueble.i).toBe("#C2412D");
  });

  it("defsGranja trae un solo filtro de grano y los patrones con id", () => {
    const t = defsGranja().join("");
    expect(t.split('<filter id="grano"').length - 1).toBe(1);
    for (const id of ["granja-tabla", "granja-piso", "granja-paja", "granja-trenza", "granja-cuadrille"])
      expect(t).toContain(`id="${id}"`);
    for (const h of t.match(/#[0-9A-Fa-f]{6}/g) ?? []) expect(COLORES_PALETA).toContain(h.toUpperCase());
  });

  it("entintar cambia el café antiguo por chocolate", () => {
    const s = entintar('<path stroke="#4E2414"/><g fill="#4e2414"/>');
    expect(s.toUpperCase()).not.toContain("4E2414");
    expect(s.split("#44120A").length - 1).toBe(2);
  });
});
