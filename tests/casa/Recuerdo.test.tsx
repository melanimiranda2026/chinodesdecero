import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

const registrar = vi.fn();
vi.mock("@/components/casa/eventos", () => ({ registrar: (...a: unknown[]) => registrar(...a) }));
vi.mock("@/components/casa/audio/voz", () => ({
  decir: vi.fn(() => Promise.resolve(true)),
  callar: vi.fn(),
}));

import { decir } from "@/components/casa/audio/voz";
import { Recuerdo } from "@/components/casa/recuerdo/Recuerdo";
import type { Pregunta } from "@/components/casa/recuerdo/elegir";

const PREGUNTA: Pregunta = { ficha: "sha1_fa1", dias: 3, tramo: 3, opciones: ["dianshi", "shafa", "yizi"] };

function montar() {
  const alTerminar = vi.fn();
  const alMostrar = vi.fn();
  const r = render(<Recuerdo pregunta={PREGUNTA} alTerminar={alTerminar} alMostrar={alMostrar} />);
  return { ...r, alTerminar, alMostrar };
}

const avanzar = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  registrar.mockReset();
  vi.mocked(decir).mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Recuerdo (你还记得吗?)", () => {
  it("muestra el título, la línea de tono y 3 opciones con el hanzi de cada objeto; dice la palabra al aparecer", async () => {
    const { alMostrar } = montar();
    expect(screen.getByText("你还记得吗?")).toBeTruthy();
    expect(document.querySelector("[data-recuerdo] [data-linea-tono]")).not.toBeNull();
    const opciones = document.querySelectorAll("[data-opcion]");
    expect(opciones.length).toBe(3);
    expect(screen.getByRole("button", { name: "沙发" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "电视" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "椅子" })).toBeTruthy();
    // cada opción es el recorte del cuarto en la zona de su objeto
    expect(document.querySelectorAll("[data-opcion] svg image").length).toBe(3);
    await avanzar(0);
    expect(alMostrar).toHaveBeenCalledTimes(1);
    expect(vi.mocked(decir)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(decir).mock.calls[0][0].map(([h]) => h).join("")).toBe("沙发");
  });

  it("el 🔊 la dice otra vez", async () => {
    montar();
    await avanzar(0);
    fireEvent.click(screen.getByRole("button", { name: "🔊" }));
    await avanzar(0);
    expect(vi.mocked(decir)).toHaveBeenCalledTimes(2);
  });

  it("tocar la correcta registra el acierto, brilla y termina", async () => {
    const { alTerminar } = montar();
    fireEvent.click(screen.getByRole("button", { name: "沙发" }));
    expect(registrar).toHaveBeenCalledWith("recuerdo_respuesta", { ficha: "sha1_fa1", dias: 3, acierto: true });
    expect(screen.getByRole("button", { name: "沙发" }).getAttribute("data-acierto")).toBe("true");
    expect(alTerminar).not.toHaveBeenCalled();
    await avanzar(1200);
    expect(alTerminar).toHaveBeenCalledTimes(1);
    expect(alTerminar).toHaveBeenCalledWith({ respondida: true, acierto: true });
  });

  it("tocar otra registra el error, marca la correcta, la dice otra vez y 继续 termina", async () => {
    const { alTerminar } = montar();
    await avanzar(0);
    vi.mocked(decir).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "电视" }));
    expect(registrar).toHaveBeenCalledWith("recuerdo_respuesta", { ficha: "sha1_fa1", dias: 3, acierto: false });
    expect(screen.getByRole("button", { name: "沙发" }).getAttribute("data-correcta")).toBe("true");
    expect(screen.getByRole("button", { name: "电视" }).getAttribute("data-error")).toBe("true");
    await avanzar(0);
    expect(vi.mocked(decir)).toHaveBeenCalledTimes(1);
    // una sola respuesta: otro toque no registra nada más
    fireEvent.click(screen.getByRole("button", { name: "椅子" }));
    expect(registrar).toHaveBeenCalledTimes(1);
    await avanzar(3000);
    expect(alTerminar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "继续" }));
    expect(alTerminar).toHaveBeenCalledWith({ respondida: true, acierto: false });
  });

  it("cerrar sin responder termina sin respuesta y sin evento", () => {
    const { alTerminar } = montar();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(alTerminar).toHaveBeenCalledWith({ respondida: false });
    expect(registrar).not.toHaveBeenCalled();
  });

  it("Escape también cierra", () => {
    const { alTerminar } = montar();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(alTerminar).toHaveBeenCalledWith({ respondida: false });
  });

  it("no hay texto en español a la vista", () => {
    const { container } = montar();
    expect(container.textContent ?? "").not.toMatch(/[áéíóúñ¿]|qué|te acuerdas/i);
  });
});
