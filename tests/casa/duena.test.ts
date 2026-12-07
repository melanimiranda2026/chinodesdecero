import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { registrar, enviarEventos, reiniciarEventos, esDuena } from "@/components/casa/eventos";

const fetchMock = vi.fn(() => Promise.resolve(new Response("{}")));

function irA(ruta: string) {
  window.history.replaceState(null, "", ruta);
}

beforeEach(() => {
  reiniciarEventos();
  localStorage.clear();
  irA("/");
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  reiniciarEventos();
  vi.unstubAllGlobals();
  irA("/");
});

test("sin marca, los eventos se envían", () => {
  registrar("entrar");
  enviarEventos();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(esDuena()).toBe(false);
});

test("?yo=1 marca el navegador y desde ahí no se envía nada", () => {
  irA("/?yo=1");
  registrar("entrar");
  enviarEventos();
  expect(fetchMock).not.toHaveBeenCalled();
  expect(esDuena()).toBe(true);

  // La marca queda guardada: en otra página sin ?yo sigue sin enviar.
  irA("/casa");
  registrar("ficha_ganada");
  enviarEventos();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("?yo=0 quita la marca", () => {
  irA("/?yo=1");
  registrar("entrar");
  irA("/?yo=0");
  registrar("entrar");
  enviarEventos();
  expect(esDuena()).toBe(false);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("otros valores de ?yo no cambian nada", () => {
  irA("/?yo=si");
  registrar("entrar");
  enviarEventos();
  expect(esDuena()).toBe(false);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
