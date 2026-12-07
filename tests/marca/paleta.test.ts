import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

function archivos(dir: string, ext: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta, ext);
    return ruta.endsWith(ext) ? [ruta] : [];
  });
}

function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("paleta de marca", () => {
  test("ningún CSS usa los cafés viejos ni la lavanda de fondo", () => {
    const prohibidos = ["#4e2414", "#5d321b", "#d6cbec", "--m-tinta", "--m-cacao"];
    const css = [...archivos("app", ".css"), ...archivos("components", ".css")];
    expect(css.length).toBeGreaterThan(0);
    const hallazgos = css.flatMap((ruta) => {
      const texto = readFileSync(ruta, "utf8").toLowerCase();
      return prohibidos.filter((p) => texto.includes(p)).map((p) => `${ruta}: ${p}`);
    });
    expect(hallazgos).toEqual([]);
  });

  test("papel sobre bermellón pasa WCAG AA", () => {
    const a = luminancia("#fff6ea");
    const b = luminancia("#c2412d");
    const contraste = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    expect(contraste).toBeGreaterThanOrEqual(4.5);
  });

  test("los tokens principales", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toContain("--boton: #c2412d");
    expect(css).toContain("--tinta: #44120a");
  });

  test("sobre el fondo --boton solo texto papel (nunca #fff ni white)", () => {
    const css = [...archivos("app", ".css"), ...archivos("components", ".css")];
    const hallazgos = css.flatMap((ruta) => {
      const reglas = readFileSync(ruta, "utf8").match(/[^{}]*\{[^{}]*\}/g) ?? [];
      return reglas
        .filter((r) => /background(-color)?\s*:[^;]*var\(--boton/.test(r) && /(^|[;{\s])color\s*:\s*(#fff(fff)?|white)\b/i.test(r))
        .map((r) => `${ruta}: ${r.trim().split("{")[0].trim()}`);
    });
    expect(hallazgos).toEqual([]);
  });
});
