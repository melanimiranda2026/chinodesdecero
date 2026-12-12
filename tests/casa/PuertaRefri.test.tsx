import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("@/components/casa/audio/voz", () => ({
  decir: vi.fn(() => Promise.resolve(true)),
  callar: vi.fn(),
  desbloquearAudio: vi.fn(),
}));
vi.mock("@/components/casa/audio/sonido", () => ({
  sfx: vi.fn(),
  musica: { tocar: vi.fn(), parar: vi.fn(), bajar: vi.fn() },
}));

import { decir } from "@/components/casa/audio/voz";
import { CasaVista } from "@/components/casa/Casa";
import { useCasa, type CasaApi } from "@/components/casa/useCasa";
import { acciones } from "@/components/casa/cocina/acciones";
import { ESTADO_INICIAL, NOMBRES_COMIDA } from "@/components/casa/cocina/datos";
import { COSAS_PUERTA, LISTA } from "@/components/casa/refri/cosas-puerta";
import { idAudio, textoHanzi } from "@/lib/silabas";

const decirMock = vi.mocked(decir);
const avanzar = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const dichos = () => decirMock.mock.calls.map((c) => textoHanzi(c[0]));

function montar() {
  let api!: CasaApi;
  function Prueba({ activo = true }: { activo?: boolean }) {
    api = useCasa();
    return <CasaVista casa={api} activo={activo} />;
  }
  const r = render(<Prueba />);
  return { ...r, api: () => api, Prueba };
}
async function mirar(api: () => CasaApi) {
  const ver = acciones("bingxiang", ESTADO_INICIAL).find((a) => a.anim === "mirarPuerta")!;
  act(() => { void api().elegir("bingxiang", ver); });
  await avanzar(4000);
  return screen.getByTestId("puerta-refri");
}

beforeEach(() => {
  vi.useFakeTimers();
  decirMock.mockReset();
  decirMock.mockImplementation(() => Promise.resolve(true));
});
afterEach(() => { vi.useRealTimers(); });

describe("el refri por fuera", () => {
  it("en el cuarto, el refri se queda quieto en el piso (no flota como los objetos chicos)", () => {
    montar();
    const clase = (id: string) => document.querySelector(`[data-objeto=${id}]`)!.className;
    expect(clase("beizi")).toMatch(/idle/);
    expect(clase("bingxiang")).not.toMatch(/idle/);
  });

  it("todo lo que se toca tiene su audio grabado", () => {
    const frases = [...COSAS_PUERTA.map((c) => c.frase), ...LISTA.map((id) => NOMBRES_COMIDA[id])];
    for (const f of frases) expect(existsSync(join(process.cwd(), "public/audio/cocina", `${idAudio(f)}.mp3`)), textoHanzi(f)).toBe(true);
  });

  it("看 muestra la puerta con todas sus cosas y el refri sigue cerrado", async () => {
    const { api } = montar();
    const puerta = await mirar(api);
    expect(dichos()).toContain("看");
    expect(puerta.querySelectorAll("[data-cosa]")).toHaveLength(COSAS_PUERTA.length);
    expect(puerta.querySelectorAll("[data-linea]")).toHaveLength(LISTA.length);
    expect(api().estado.bingxiang).toBe("cerrado");
    expect(api().ocupado).toBe(true);
  });

  it("tocar un imán, una foto o una línea de la lista dice lo que es", async () => {
    const { api } = montar();
    const puerta = await mirar(api);
    decirMock.mockClear();
    for (const n of ["苹果", "这是照片", "牛奶"]) {
      fireEvent.click(within(puerta).getByRole("button", { name: n }));
      await avanzar(1000);
    }
    expect(dichos()).toEqual(["苹果", "这是照片", "牛奶"]);
  });

  it("arrastrar un imán lo mueve, no lo nombra, y queda ahí al volver a mirar", async () => {
    const { api } = montar();
    const puerta = await mirar(api);
    decirMock.mockClear();
    const caja = puerta.querySelector("[data-cosa]")!.parentElement!;
    caja.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 400, width: 200, height: 400, x: 0, y: 0, toJSON: () => ({}) });
    const iman = within(puerta).getByRole("button", { name: "草莓" });
    const antes = iman.style.left;
    fireEvent.pointerDown(iman, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(iman, { pointerId: 1, clientX: 90, clientY: 50 });
    fireEvent.pointerUp(iman, { pointerId: 1 });
    fireEvent.click(iman);
    await avanzar(1000);
    expect(dichos()).toEqual([]);
    const despues = iman.style.left;
    expect(despues).not.toBe(antes);

    fireEvent.click(within(puerta).getByRole("button", { name: "关" }));
    await avanzar(1000);
    expect(screen.queryByTestId("puerta-refri")).toBeNull();
    expect(api().ocupado).toBe(false);
    const otra = await mirar(api);
    expect(within(otra).getByRole("button", { name: "草莓" }).style.left).toBe(despues);
  });

  it("打开 desde la puerta abre el refri y lo muestra por dentro", async () => {
    const { api } = montar();
    const puerta = await mirar(api);
    fireEvent.click(within(puerta).getByRole("button", { name: "打开" }));
    await avanzar(6000);
    expect(screen.queryByTestId("puerta-refri")).toBeNull();
    expect(screen.getByTestId("refri")).toBeTruthy();
    expect(api().estado.bingxiang).toBe("abierto");
  });

  it("si se oculta la pestaña, sale y la casa queda libre", async () => {
    const { api, rerender, Prueba } = montar();
    await mirar(api);
    rerender(<Prueba activo={false} />);
    await avanzar(100);
    expect(screen.queryByTestId("puerta-refri")).toBeNull();
    expect(api().ocupado).toBe(false);
  });

  it("sin español a la vista: solo hanzi, pinyin y emoji", async () => {
    const { api } = montar();
    const copia = (await mirar(api)).cloneNode(true) as HTMLElement;
    copia.querySelectorAll("[data-pinyin]").forEach((n) => n.remove());
    expect(copia.textContent ?? "").not.toMatch(/[A-Za-zÁÉÍÓÚáéíóúñÑ]/);
  });
});
