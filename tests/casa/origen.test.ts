import { describe, expect, it } from "vitest";
import { origenDe } from "@/components/casa/origen";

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
