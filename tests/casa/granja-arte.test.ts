import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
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

  const RUTA_FRENTE = join(process.cwd(), "public", "arte", "cocina", "cuarto_cocina_frente.svg");
  const RUTA_CUARTO = join(process.cwd(), "public", "arte", "cocina", "cuarto_cocina.svg");

  it("el cuarto de la cocina es de granja", () => {
    const svg = readFileSync(RUTA_CUARTO, "utf8");
    expect(svg.toUpperCase()).not.toContain("4E2414");
    expect(svg).toContain('filter="url(#grano)"');
    expect(svg).toContain("url(#granja-tabla)");
    expect(svg).toContain("#C2412D");
    // el fardo y el saco van en la capa de adelante; el 米 está dibujado con trazos bermellón, no escrito como texto
    const frente = readFileSync(RUTA_FRENTE, "utf8");
    expect(frente).toContain("url(#granja-paja)");
    expect(frente.match(/viewBox="([^"]+)"/)?.[1]).toBe("0 0 1000 1000");
    expect(frente).toMatch(/<g aria-label="米"[^>]*stroke="#C2412D"[^>]*><path d="M[^"]+"/i);
    expect(svg.match(/viewBox="([^"]+)"/)?.[1]).toBe("0 0 1000 1000");
    expect(statSync(RUTA_CUARTO).size).toBeLessThan(400 * 1024);
  });

  it("todos los SVG de la cocina están bien formados (uno roto no se ve en el juego)", () => {
    const carpeta = join(process.cwd(), "public", "arte", "cocina");
    for (const a of readdirSync(carpeta).filter((n) => n.endsWith(".svg"))) {
      const doc = new DOMParser().parseFromString(readFileSync(join(carpeta, a), "utf8"), "image/svg+xml");
      expect(doc.querySelector("parsererror"), a).toBeNull();
    }
  });

  it("el cuarto usa solo la paleta", () => {
    const svg = readFileSync(RUTA_CUARTO, "utf8") + readFileSync(RUTA_FRENTE, "utf8");
    const fuera = [...new Set((svg.match(/#[0-9A-Fa-f]{6}/g) ?? []).map((h) => h.toUpperCase()))].filter((h) => !COLORES_PALETA.includes(h));
    expect(fuera).toEqual([]);
  });
});
