import { afterEach, describe, expect, it, vi } from "vitest";
import { guardarOrigen, origenDe, origenGuardado } from "@/components/casa/origen";

describe("origenDe", () => {
  it("usa el valor de ?v= en minúsculas cuando cumple el formato", () => {
    expect(origenDe("https://chinodesdecero.com/?v=Radical-Boca", "")).toBe("radical-boca");
  });

  it("ignora ?v= con caracteres no permitidos y usa el dominio del referente", () => {
    expect(origenDe("https://chinodesdecero.com/?v=<script>", "https://www.tiktok.com/@x")).toBe("tiktok.com");
  });

  it("sin ?v= ni referente devuelve directo", () => {
    expect(origenDe("https://chinodesdecero.com/", "")).toBe("directo");
  });

  it("con un referente inválido devuelve directo", () => {
    expect(origenDe("https://chinodesdecero.com/", "no es una url")).toBe("directo");
  });

  it("quita www. del dominio del referente", () => {
    expect(origenDe("https://chinodesdecero.com/", "https://www.instagram.com/p/abc")).toBe("instagram.com");
  });

  it("rechaza ?v= de más de 40 caracteres", () => {
    const largo = "a".repeat(41);
    expect(origenDe(`https://chinodesdecero.com/?v=${largo}`, "https://www.youtube.com/")).toBe("youtube.com");
  });

  it("nunca lanza, aunque la URL sea inválida", () => {
    expect(() => origenDe("%%%", "%%%")).not.toThrow();
    expect(origenDe("%%%", "%%%")).toBe("directo");
  });
});

describe("origenDe: visitas desde dentro del sitio", () => {
  it("un referente con el mismo dominio cuenta como directo", () => {
    expect(origenDe("https://chinodesdecero.com/", "https://chinodesdecero.com/sobre")).toBe("directo");
  });

  it("el mismo dominio con y sin www. cuenta como directo", () => {
    expect(origenDe("https://chinodesdecero.com/", "https://www.chinodesdecero.com/videos")).toBe("directo");
    expect(origenDe("https://www.chinodesdecero.com/", "https://chinodesdecero.com/puzzle")).toBe("directo");
  });

  it("el mismo dominio con ?v= válido devuelve el valor de v", () => {
    expect(origenDe("https://chinodesdecero.com/?v=radical-boca", "https://chinodesdecero.com/sobre")).toBe("radical-boca");
  });

  it("otro dominio sigue devolviendo ese dominio", () => {
    expect(origenDe("https://chinodesdecero.com/", "https://www.tiktok.com/@x")).toBe("tiktok.com");
  });
});

describe("guardarOrigen / origenGuardado", () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });
  const sitio = "https://www.chinoconlavaca.com";

  it("guarda el origen la primera vez y no lo pisa", () => {
    guardarOrigen(`${sitio}/?v=radicales-boca`, "");
    guardarOrigen(`${sitio}/?v=otro`, "");
    expect(sessionStorage.getItem("cdc.origen")).toBe("radicales-boca");
  });

  it("origenGuardado devuelve lo guardado, o directo si no hay nada", () => {
    expect(origenGuardado(`${sitio}/inmersion`, `${sitio}/`)).toBe("directo");
    guardarOrigen(`${sitio}/?v=radicales-boca`, "");
    expect(origenGuardado(`${sitio}/inmersion`, `${sitio}/`)).toBe("radicales-boca");
  });

  it("no lanza si sessionStorage falla", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("x");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("x");
    });
    expect(() => guardarOrigen(`${sitio}/?v=a`, "")).not.toThrow();
    expect(origenGuardado(`${sitio}/?v=a`, "")).toBe("a");
  });
});
