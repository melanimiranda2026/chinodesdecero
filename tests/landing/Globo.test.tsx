import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const { aprobados } = vi.hoisted(() => ({ aprobados: new Set<string>() }));

vi.mock("@/components/landing/audios", () => ({ AUDIOS_APROBADOS: aprobados }));
vi.mock("@/components/casa/audio/voz", () => ({
  decir: vi.fn(() => Promise.resolve(true)),
  callar: vi.fn(),
  desbloquearAudio: vi.fn(),
}));

import { decir } from "@/components/casa/audio/voz";
import { Globo } from "@/components/landing/Globo";
import type { Frase } from "@/components/landing/textos";

const frase: Frase = { id: "prueba", zh: "欢迎来我家！", py: "Huānyíng lái wǒ jiā!", es: "¡Te doy la bienvenida a mi casa!" };

beforeEach(() => {
  aprobados.clear();
  vi.mocked(decir).mockClear();
});

describe("Globo de 小牛", () => {
  it("muestra el chino (lang zh-Hans), el pinyin y el español", () => {
    render(<Globo frase={frase} />);
    const zh = screen.getByText(frase.zh);
    expect(zh.getAttribute("lang")).toBe("zh-Hans");
    expect(screen.getByText(frase.py)).toBeTruthy();
    expect(screen.getByText(frase.es)).toBeTruthy();
  });

  it("sin audio aprobado no hay botón para escuchar", () => {
    render(<Globo frase={frase} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("con el audio aprobado, el botón Escuchar lo toca con decir", () => {
    aprobados.add("prueba");
    render(<Globo frase={frase} />);
    const boton = screen.getByRole("button", { name: "Escuchar" });
    fireEvent.click(boton);
    expect(decir).toHaveBeenCalledTimes(1);
    expect(vi.mocked(decir).mock.calls[0][1]?.src).toContain("prueba");
  });
});
