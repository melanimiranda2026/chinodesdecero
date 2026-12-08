import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const registrar = vi.fn();
vi.mock("@/components/casa/eventos", () => ({ registrar: (...a: unknown[]) => registrar(...a) }));

import { Pie } from "@/components/pagina/Pie";
import { TIKTOK, YOUTUBE } from "@/components/pagina/contenido";

describe("secciones de la página", () => {
  beforeEach(() => registrar.mockClear());

  it("el pie solo anuncia lo que falta abrir (el living ya está abierto)", () => {
    const { container } = render(<Pie />);
    const t = (container.textContent ?? "").replace(/\s+/g, " ");
    expect(t).toContain("cuando abran el dormitorio y el baño");
    expect(t).not.toContain("el living");
  });

  it("el pie enlaza a TikTok en otra pestaña", () => {
    render(<Pie />);
    const t = screen.getByRole("link", { name: "TikTok" });
    expect(t.getAttribute("href")).toBe(TIKTOK.url);
    expect(t.getAttribute("target")).toBe("_blank");
  });

  it("el pie enlaza a YouTube en otra pestaña", () => {
    render(<Pie />);
    const y = screen.getByRole("link", { name: "YouTube" });
    expect(y.getAttribute("href")).toBe(YOUTUBE.url);
    expect(y.getAttribute("target")).toBe("_blank");
  });

  it("el pie tiene su título y el formulario de correo", () => {
    render(<Pie />);
    expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
    expect(screen.getByLabelText(/tu correo/i)).toBeTruthy();
  });

  it("el texto de la página no dice \"entiendes\" ni \"aprende chino en TikTok\"", () => {
    const { container } = render(<Pie />);
    const texto = (container.textContent ?? "").toLowerCase();
    expect(texto).not.toContain("entiendes");
    expect(texto).not.toContain("aprende chino en tiktok");
    expect(texto).not.toMatch(/anki/);
  });
});


describe("TikTok", () => {
  it("el enlace va a la cuenta oficial @chinoconlavaca", async () => {
    const { TIKTOK } = await import("@/components/pagina/contenido");
    expect(TIKTOK.url).toBe("https://www.tiktok.com/@chinoconlavaca");
  });
});
