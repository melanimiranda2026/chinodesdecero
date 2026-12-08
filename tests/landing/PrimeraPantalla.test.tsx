import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";

vi.mock("@/components/casa/audio/voz", () => ({
  decir: vi.fn(() => Promise.resolve(true)),
  callar: vi.fn(),
  desbloquearAudio: vi.fn(),
}));

import { PrimeraPantalla } from "@/components/landing/PrimeraPantalla";
import { TEXTOS } from "@/components/landing/textos";

describe("Primera pantalla de la landing", () => {
  it("tiene un solo h1, con 'Aquí vives el chino.'", () => {
    render(<PrimeraPantalla total={2029} />);
    const h1 = screen.getAllByRole("heading", { level: 1 });
    expect(h1).toHaveLength(1);
    expect(h1[0].textContent?.replace(/\s+/g, " ").trim()).toBe("Aquí vives el chino.");
  });

  it("un enlace 'Entrar a la casa' lleva a /inmersion", () => {
    render(<PrimeraPantalla total={2029} />);
    const enlace = screen.getByRole("link", { name: /Entrar a la casa/ });
    expect(enlace.getAttribute("href")).toBe("/inmersion");
  });

  it("小牛 da la bienvenida en su globo", () => {
    render(<PrimeraPantalla total={2029} />);
    expect(screen.getByText("欢迎来我家！")).toBeTruthy();
  });

  it("con total 2029 muestra '2.029 aprendiendo con nosotros'", () => {
    const { container } = render(<PrimeraPantalla total={2029} />);
    expect(container.textContent).toContain("2.029");
    expect(container.textContent).toContain("aprendiendo con nosotros");
  });

  it("con total 0 no muestra el contador", () => {
    const { container } = render(<PrimeraPantalla total={0} />);
    expect(container.textContent).not.toContain("aprendiendo con nosotros");
  });
});

describe("textos de 小牛", () => {
  it("la portada y las 3 frases de 'Sobre Niu Niu' son las del spec", () => {
    expect(TEXTOS.portada.globo).toMatchObject({ zh: "欢迎来我家！", py: "Huānyíng lái wǒ jiā!", es: "¡Te doy la bienvenida a mi casa!" });
    expect(TEXTOS.sobre.map(({ zh, py, es }) => ({ zh, py, es }))).toEqual([
      { zh: "你好！我是小牛，你的中文老师。", py: "Nǐ hǎo! Wǒ shì Xiǎo Niú, nǐ de Zhōngwén lǎoshī.", es: "¡Hola! Soy 小牛, tu profe de chino." },
      { zh: "我只说中文。看图，你就懂！", py: "Wǒ zhǐ shuō Zhōngwén. Kàn tú, nǐ jiù dǒng!", es: "Solo hablo chino. ¡Mira el dibujo y me entiendes!" },
      { zh: "别担心，我帮你复习。", py: "Bié dānxīn, wǒ bāng nǐ fùxí.", es: "No te preocupes: yo te ayudo a repasar." },
    ]);
  });
});

describe("app/page.tsx", () => {
  it("no carga el juego: no importa Casa ni la Portada de la casa", () => {
    const fuente = readFileSync("app/page.tsx", "utf8");
    expect(fuente).not.toMatch(/@\/components\/casa\/Casa\b/);
    expect(fuente).not.toMatch(/@\/components\/pagina\/Portada\b/);
    expect(fuente).toMatch(/PrimeraPantalla/);
  });
});
