import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

let ruta = "/";
vi.mock("next/navigation", () => ({ usePathname: () => ruta }));

import { Menu } from "@/components/pagina/Menu";

describe("menú", () => {
  afterEach(() => {
    cleanup();
    ruta = "/";
  });

  it("la marca va a / y los enlaces a /inmersion, /logica y /videos", () => {
    render(<Menu />);
    const nav = screen.getByRole("navigation", { name: "Principal" });
    const hrefs = Array.from(nav.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/", "/inmersion", "/logica", "/videos"]);
    expect(screen.getByRole("link", { name: /Inmersión/ }).getAttribute("href")).toBe("/inmersion");
    expect(screen.getByRole("link", { name: /Lógica/ }).getAttribute("href")).toBe("/logica");
  });

  it("la marca es el sello 牛 seguido de 'chino con la vaca' (sin el dibujo de la vaca)", () => {
    render(<Menu />);
    const nav = screen.getByRole("navigation", { name: "Principal" });
    const marca = nav.querySelector('a[href="/"]') as HTMLAnchorElement;
    expect(marca.textContent?.replace(/\s+/g, "")).toBe("牛chinoconlavaca");
    expect(marca.querySelector("img, svg")).toBeNull();
    expect(screen.getByRole("link", { name: "chino con la vaca" })).toBe(marca);
  });

  it("los clics navegan normal (sin interceptar)", () => {
    render(<Menu />);
    expect(fireEvent.click(screen.getByRole("link", { name: /Lógica/ }))).toBe(true);
  });

  it("el botón ☰ abre y cierra la lista, y se cierra al elegir un enlace", () => {
    render(<Menu />);
    const boton = screen.getByRole("button", { name: "Menú" });
    expect(boton.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(boton);
    expect(boton.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(boton);
    expect(boton.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(boton);
    fireEvent.click(screen.getByRole("link", { name: /Videos/ }));
    expect(boton.getAttribute("aria-expanded")).toBe("false");
  });
});
