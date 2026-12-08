import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

vi.mock("@/components/casa/audio/voz", () => ({
  decir: vi.fn(() => Promise.resolve(true)),
  callar: vi.fn(),
  desbloquearAudio: vi.fn(),
}));
vi.mock("@/components/casa/eventos", () => ({ registrar: vi.fn() }));
vi.mock("@/lib/aprendiendo", () => ({ contarAprendiendo: vi.fn(async () => ({ total: 2029 })) }));

import Home from "@/app/page";
import { LoQueHaras } from "@/components/landing/LoQueHaras";
import { Inmersion } from "@/components/landing/Inmersion";
import { Logica } from "@/components/landing/Logica";
import { SobreNiuNiu } from "@/components/landing/SobreNiuNiu";
import { Videos } from "@/components/landing/Videos";
import { Final } from "@/components/landing/Final";
import { TEXTOS } from "@/components/landing/textos";
import { TIKTOK, YOUTUBE } from "@/components/pagina/contenido";

const HANZI = /[一-鿿]/;

afterEach(cleanup);

describe("Lo que vas a hacer", () => {
  it("muestra al menos 3 ejemplos reales, cada uno con hanzi y español", () => {
    render(<LoQueHaras />);
    const seccion = screen.getByRole("region", { name: /Lo que vas a hacer/ });
    const ejemplos = within(seccion).getAllByRole("listitem").filter((li) => li.parentElement?.parentElement === seccion);
    expect(ejemplos.length).toBeGreaterThanOrEqual(3);
    for (const e of ejemplos) {
      expect(e.textContent).toMatch(HANZI);
      expect(e.textContent).toMatch(/[a-záéíóúñ]{3,}/i);
    }
  });

  it("usa palabras que existen en la casa y el puzzle", () => {
    const { container } = render(<LoQueHaras />);
    const t = container.textContent ?? "";
    expect(t).toContain("沙发");
    expect(t).toContain("shāfā");
    expect(t).toContain("sofá");
    expect(t).not.toContain("茶壶");
    expect(t).toContain("苹果");
    expect(t).toContain("冰箱");
  });
});

describe("Inmersión", () => {
  it("heading con 'Inmersión' y 浸, y 'Pruébalo' lleva a /inmersion", () => {
    render(<Inmersion />);
    const h = screen.getByRole("heading", { level: 2 });
    expect(h.textContent).toContain("Inmersión");
    expect(h.textContent).toContain("浸");
    expect(screen.getByRole("link", { name: /Pruébalo/ }).getAttribute("href")).toBe("/inmersion");
  });
});

describe("Inmersión: honestidad y arte", () => {
  it("dice que hoy se empieza en el living y no que la cocina está abierta", () => {
    const { container } = render(<Inmersion />);
    const t = container.textContent ?? "";
    expect(t).toContain("Hoy empiezas en el living; la cocina se abre jugando. Pronto, el resto de la casa.");
    expect(t).not.toContain("Hoy está abierta la cocina");
    const img = container.querySelector("img");
    expect(img?.getAttribute("src") ?? "").toContain("living");
    expect(img?.getAttribute("alt") ?? "").toMatch(/living/i);
  });
});

describe("Videos: texto", () => {
  it("no promete una o dos palabras", () => {
    expect(TEXTOS.videos.texto).toContain("pocas palabras");
    expect(TEXTOS.videos.texto).not.toContain("una o dos");
  });
});

describe("Lógica", () => {
  it("heading con 'Lógica' y 理, y 'Pruébalo' lleva a /logica", () => {
    render(<Logica />);
    const h = screen.getByRole("heading", { level: 2 });
    expect(h.textContent).toContain("Lógica");
    expect(h.textContent).toContain("理");
    expect(screen.getByRole("link", { name: /Pruébalo/ }).getAttribute("href")).toBe("/logica");
  });

  it("muestra 西红柿 desarmado: 西 oeste · 红 rojo · 柿 kaki → tomate", () => {
    const { container } = render(<Logica />);
    for (const c of ["西", "红", "柿"]) expect(screen.getByText(c)).toBeTruthy();
    const t = container.textContent ?? "";
    for (const w of ["oeste", "rojo", "kaki", "tomate"]) expect(t).toContain(w);
  });
});

describe("Sobre Niu Niu", () => {
  it("heading 'Sobre Niu Niu' y las 3 frases de 小牛 en globos", () => {
    render(<SobreNiuNiu total={2029} />);
    expect(screen.getByRole("heading", { level: 2, name: "Sobre Niu Niu" })).toBeTruthy();
    for (const f of TEXTOS.sobre) {
      expect(screen.getByText(f.zh)).toBeTruthy();
      expect(screen.getByText(f.es)).toBeTruthy();
    }
  });

  it("con total > 0 muestra el contador grande", () => {
    const { container } = render(<SobreNiuNiu total={2029} />);
    expect(container.textContent).toContain("2.029");
    expect(container.textContent).toContain("aprendiendo con nosotros");
  });

  it("con total 0 no muestra el contador", () => {
    const { container } = render(<SobreNiuNiu total={0} />);
    expect(container.textContent).not.toContain("aprendiendo con nosotros");
    expect(container.textContent).not.toMatch(/\b0\b/);
  });
});

describe("Videos", () => {
  it("enlaza a TikTok y YouTube en otra pestaña, y a /videos", () => {
    render(<Videos />);
    for (const [nombre, url] of [
      ["TikTok", TIKTOK.url],
      ["YouTube", YOUTUBE.url],
    ] as const) {
      const a = screen.getByRole("link", { name: new RegExp(nombre) });
      expect(a.getAttribute("href")).toBe(url);
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toContain("noopener");
    }
    const todos = screen.getAllByRole("link").filter((a) => a.getAttribute("href") === "/videos");
    expect(todos).toHaveLength(1);
  });
});

describe("Final", () => {
  it("otro 'Entrar a la casa' a /inmersion y el formulario del correo", () => {
    render(<Final />);
    expect(screen.getByRole("link", { name: /Entrar a la casa/ }).getAttribute("href")).toBe("/inmersion");
    expect(screen.getByLabelText(/tu correo/i)).toBeTruthy();
  });
});

describe("la landing entera", () => {
  it("tiene exactamente un h1 y todas las secciones en orden", async () => {
    const { container } = render(await Home());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const h2 = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent ?? "");
    const orden = ["Lo que vas a hacer", "Inmersión", "Lógica", "Sobre Niu Niu", TEXTOS.videos.titulo, TEXTOS.final.titulo];
    const posiciones = orden.map((o) => h2.findIndex((t) => t.includes(o)));
    expect(posiciones.every((p) => p >= 0)).toBe(true);
    expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
    expect(container.querySelectorAll('a[href="/inmersion"]').length).toBeGreaterThanOrEqual(3);
  });
});
