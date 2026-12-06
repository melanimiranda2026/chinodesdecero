import { describe, expect, it } from "vitest";
import { hayMasPaginas } from "@/lib/panel/paginar";

describe("hayMasPaginas", () => {
  it("una página vacía termina la lectura", () => {
    expect(hayMasPaginas([])).toBe(false);
  });

  it("null o undefined terminan la lectura", () => {
    expect(hayMasPaginas(null)).toBe(false);
    expect(hayMasPaginas(undefined)).toBe(false);
  });

  it("una página corta pero no vacía NO termina la lectura (Max rows bajado en Supabase)", () => {
    expect(hayMasPaginas(new Array(100).fill({}))).toBe(true);
  });

  it("una página completa sigue leyendo", () => {
    expect(hayMasPaginas(new Array(1000).fill({}))).toBe(true);
  });
});
