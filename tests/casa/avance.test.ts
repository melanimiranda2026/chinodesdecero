import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cargarAvance, guardarAvance, CLAVE_AVANCE, validarAvance, avanceInicial } from "@/components/casa/avance";
import { registrar, enviarEventos, reiniciarEventos } from "@/components/casa/eventos";
import { ESTADO_INICIAL, ACOPLADOS, VALORES, type ObjetoId } from "@/components/casa/cocina/datos";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  reiniciarEventos();
});
afterEach(() => vi.restoreAllMocks());

describe("avance", () => {
  it("sin nada guardado devuelve el inicial", () => {
    expect(cargarAvance()).toEqual({ estado: ESTADO_INICIAL, medallas: {}, escuchadas: [], palabras: [], cuartos: {}, fichas: [], fechasFichas: {}, recuerdo: { hechos: [] } });
  });
  it("si localStorage.getItem lanza, devuelve el inicial; guardar no lanza", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    expect(cargarAvance()).toEqual(avanceInicial());
    expect(() => guardarAvance(avanceInicial())).not.toThrow();
  });
  it("guarda y recupera en cdc.avance.v1", () => {
    const a = { ...avanceInicial(), escuchadas: ["ni3"], medallas: { cortar: "oro" as const } };
    guardarAvance(a);
    expect(localStorage.getItem(CLAVE_AVANCE)).toBeTruthy();
    expect(cargarAvance()).toEqual(a);
  });
  it("JSON roto o forma desconocida cae al inicial por objeto", () => {
    localStorage.setItem(CLAVE_AVANCE, "{no es json");
    expect(cargarAvance()).toEqual(avanceInicial());
    const v = validarAvance({ estado: { beizi: "vacio", extra: "x" }, medallas: { a: "diamante", b: "plata" }, escuchadas: ["x", 3, "x"] });
    expect(v.estado).toEqual(ESTADO_INICIAL);
    expect(v.medallas).toEqual({ b: "plata" });
    expect(v.escuchadas).toEqual(["x"]);
  });
});

describe("eventos", () => {
  it("junta en cola, envía como Blob application/json con sendBeacon al salir y nunca lanza", async () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
    registrar("entrar");
    registrar("tocar_objeto", { id: "beizi" });
    enviarEventos(true);
    expect(beacon).toHaveBeenCalledTimes(1);
    const [url, blob] = beacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe("/api/eventos");
    expect(blob.type).toBe("application/json");
    const cuerpo = JSON.parse(await blob.text());
    expect(cuerpo.eventos.map((e: { nombre: string }) => e.nombre)).toEqual(["entrar", "tocar_objeto"]);
    expect(typeof cuerpo.sesion).toBe("string");
  });
  it("ignora nombres desconocidos", () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
    // @ts-expect-error nombre fuera de la lista
    registrar("inventado");
    enviarEventos(true);
    expect(beacon).not.toHaveBeenCalled();
  });
});

import { estadoValido } from "@/components/casa/avance";
import { estadosAlcanzables } from "@/components/casa/cocina/acciones";

describe("estadoValido: objetos nuevos", () => {
  it("un avance de antes (8 llaves) conserva esos 8 y los nuevos toman el inicial", () => {
    const viejo = { beizi: "agua", wan: "vacio", panzi: "lleno", kuaizi: "limpio", pingguo: "limpio", bingxiang: "cerrado", guo: "vacio", chahu: "lleno" };
    expect(estadoValido(viejo)).toEqual({ ...ESTADO_INICIAL, beizi: "agua", pingguo: "limpio" });
  });
  it("un valor desconocido en un objeto nuevo vuelve a su inicial sin tocar el resto", () => {
    const e = { ...ESTADO_INICIAL, beizi: "agua", deng: "rota" };
    expect(estadoValido(e)).toEqual({ ...ESTADO_INICIAL, beizi: "agua" });
  });
  it("los 8 de siempre se validan juntos: un valor imposible los devuelve al inicial y el nuevo se conserva", () => {
    const e = { ...ESTADO_INICIAL, beizi: "agua", pingguo: "xyz", deng: "apagada", mao: "mesa" };
    expect(estadoValido(e)).toEqual({ ...ESTADO_INICIAL, deng: "apagada", mao: "mesa" });
  });
  it("llaves desconocidas se descartan", () => {
    expect(estadoValido({ ...ESTADO_INICIAL, fantasma: "x" })).toEqual(ESTADO_INICIAL);
  });
  it("VALORES: el inicial siempre es un valor posible y los acoplados coinciden con lo alcanzable", () => {
    for (const id of Object.keys(ESTADO_INICIAL) as ObjetoId[]) expect(VALORES[id]).toContain(ESTADO_INICIAL[id]);
    for (const id of ACOPLADOS) {
      const vistos = [...new Set(estadosAlcanzables().map((e) => e[id]))].sort();
      expect([...VALORES[id]].sort()).toEqual(vistos);
    }
  });
});

describe("estadoValido: valores y combinaciones", () => {
  it("acepta un estado alcanzable", () => {
    const e = estadosAlcanzables().find((x) => x.pingguo === "limpio")!;
    expect(estadoValido(e)).toEqual(e);
  });
  it("forma valida con un valor inexistente cae al inicial", () => {
    expect(estadoValido({ ...ESTADO_INICIAL, pingguo: "xyz" })).toEqual(ESTADO_INICIAL);
  });
  it("un valor real de otro objeto pero inalcanzable en este (kuaizi sucio) cae al inicial", () => {
    // El espacio alcanzable es el producto completo de valores por objeto (864 estados): no hay
    // "combinacion" imposible, solo valores imposibles; los palillos nunca se ensucian.
    const e = { ...ESTADO_INICIAL, kuaizi: "sucio" };
    expect(estadosAlcanzables().some((x) => x.kuaizi === "sucio")).toBe(false);
    expect(estadoValido(e)).toEqual(ESTADO_INICIAL);
  });
});

import { fusionar, MAX_ESCUCHADAS } from "@/components/casa/avance";

describe("fusionar", () => {
  const limpio = { ...ESTADO_INICIAL, pingguo: "limpio" };
  const local = { ...avanceInicial(), escuchadas: ["l"], medallas: { cortar: "plata" as const } };
  const remoto = { ...avanceInicial(), estado: limpio, escuchadas: ["r"], medallas: { cortar: "oro" as const }, correo: "r@x.cl" };
  it("si el estado no cambio localmente, toma el del servidor", () => {
    const f = fusionar(local, remoto, false);
    expect(f.estado).toEqual(limpio);
    expect(f.escuchadas).toEqual(["r", "l"]);
    expect(f.medallas.cortar).toBe("oro");
  });
  it("si el estado cambio localmente, conserva el local", () => {
    const f = fusionar({ ...local, estado: { ...ESTADO_INICIAL, pingguo: "cortado" } }, remoto, true);
    expect(f.estado.pingguo).toBe("cortado");
  });
  it("prefiere el correo en memoria y limita las escuchadas", () => {
    const muchas = Array.from({ length: MAX_ESCUCHADAS }, (_, i) => `r${i}`);
    const f = fusionar({ ...local, correo: "l@x.cl" }, { ...remoto, escuchadas: muchas }, false);
    expect(f.correo).toBe("l@x.cl");
    expect(f.escuchadas.length).toBe(MAX_ESCUCHADAS);
  });
});

describe("palabras abiertas", () => {
  it("un avance viejo sin palabras da []", () => {
    expect(validarAvance({ estado: {}, medallas: {}, escuchadas: [] }).palabras).toEqual([]);
  });
  it("filtra ids desconocidos, repetidos y no-strings", () => {
    const v = validarAvance({ estado: {}, medallas: {}, escuchadas: [], palabras: ["xi1_hong2_shi4", "no_existe", "xi1_hong2_shi4", 3] });
    expect(v.palabras).toEqual(["xi1_hong2_shi4"]);
  });
  it("avanceInicial trae palabras []", () => {
    expect(avanceInicial().palabras).toEqual([]);
  });
  it("la fusion une las palabras sin repetir", () => {
    const f = fusionar(
      { ...avanceInicial(), palabras: ["ta1_ella", "shui2_guo3"] },
      { ...avanceInicial(), palabras: ["xi1_hong2_shi4", "ta1_ella"] },
      false,
    );
    expect(f.palabras).toEqual(["xi1_hong2_shi4", "ta1_ella", "shui2_guo3"]);
  });
});

import { avancePendiente } from "@/components/casa/avance";

describe("avancePendiente con palabras", () => {
  it("deja pasar las palabras validas y descarta el correo", () => {
    const p = avancePendiente({ ...avanceInicial(), palabras: ["ta1_ella", "no_existe"], correo: "a@b.cl" });
    expect(p?.palabras).toEqual(["ta1_ella"]);
    expect(p).not.toHaveProperty("correo");
  });
});

import { LIVING } from "@/components/casa/living/cuarto";
import { todasLasFichas } from "@/components/casa/motor/progreso";

describe("cuartos y fichas", () => {
  const [f1, f2] = todasLasFichas(LIVING);
  it("un avance antiguo da cuartos {} y fichas [] y conserva el correo", () => {
    const v = validarAvance({ estado: {}, medallas: {}, escuchadas: [], palabras: [], correo: "a@b.cl" });
    expect(v.cuartos).toEqual({});
    expect(v.fichas).toEqual([]);
    expect(v.correo).toBe("a@b.cl");
  });
  it("avanceInicial trae cuartos {} y fichas []", () => {
    expect(avanceInicial().cuartos).toEqual({});
    expect(avanceInicial().fichas).toEqual([]);
  });
  it("descarta lo desconocido y conserva lo valido", () => {
    const v = validarAvance({
      cuartos: {
        living: { tocados: ["shafa", "nope", "shafa"], logros: ["zuo@shafa", "zuo@nope", "x@shafa", 3] },
        banco: { tocados: ["a"], logros: [] },
      },
      fichas: [f1, "xx", f1, f2],
    });
    expect(v.cuartos).toEqual({ living: { tocados: ["shafa"], logros: ["zuo@shafa"] } });
    expect(v.fichas).toEqual([f1, f2]);
  });
  it("fusionar une tocados, logros y fichas en orden remoto + local", () => {
    const base = avanceInicial();
    const f = fusionar(
      { ...base, cuartos: { living: { tocados: ["yizi", "shafa"], logros: ["zuo@yizi"] } }, fichas: [f2, f1] },
      { ...base, cuartos: { living: { tocados: ["shafa"], logros: ["zuo@shafa"] } }, fichas: [f1] },
      false,
    );
    expect(f.cuartos.living).toEqual({ tocados: ["shafa", "yizi"], logros: ["zuo@shafa", "zuo@yizi"] });
    expect(f.fichas).toEqual([f1, f2]);
  });
});


describe("sincronizar con cuartos y fichas", () => {
  const [f1, f2] = todasLasFichas(LIVING);
  const remoto = { ...avanceInicial(), cuartos: { living: { tocados: ["shafa"], logros: [] } }, fichas: [f1] };
  const local = { ...avanceInicial(), cuartos: { living: { tocados: ["yizi"], logros: [] } }, fichas: [f2] };
  const simular = (datos: unknown) => {
    vi.resetModules();
    vi.doMock("@/lib/supabase/navegador", () => ({
      crearClienteNavegador: () => ({ auth: { getSession: async () => ({ data: { session: {} } }) } }),
    }));
    vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => ({ datos }) }));
  };
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock("@/lib/supabase/navegador");
    vi.resetModules();
  });
  it("al adoptar el remoto conserva lo local y pide subir", async () => {
    simular(remoto);
    const { sincronizar: s } = await import("@/components/casa/avance");
    const r = await s(local, false);
    expect(r.tipo).toBe("remoto");
    if (r.tipo !== "remoto") return;
    expect(r.avance.fichas).toEqual([f1, f2]);
    expect(r.avance.cuartos.living).toEqual({ tocados: ["shafa", "yizi"], logros: [] });
    expect(r.subir).toBe(true);
  });
  it("en la rama subir lleva la unión con lo del remoto", async () => {
    simular({ ...remoto, escuchadas: [] });
    const { sincronizar: s } = await import("@/components/casa/avance");
    const r = await s({ ...local, escuchadas: ["a"] }, true);
    expect(r.tipo).toBe("subir");
    if (r.tipo !== "subir") return;
    expect(r.fichas).toEqual([f1, f2]);
    expect(r.cuartos.living?.tocados).toEqual(["shafa", "yizi"]);
  });
  it("remoto: lleva las fechas y el recuerdo de ambos lados (fecha más antigua, hechos unidos, ultimoDia máximo)", async () => {
    const rem = { ...remoto, fechasFichas: { [f1]: "2026-12-03" }, recuerdo: { ultimoDia: "2026-12-05", hechos: [`${f1}@1`] } };
    const loc = { ...local, fichas: [f1, f2], fechasFichas: { [f1]: "2026-12-01", [f2]: "2026-12-04" }, recuerdo: { ultimoDia: "2026-12-06", hechos: [`${f2}@1`] } };
    simular(rem);
    const { sincronizar: s } = await import("@/components/casa/avance");
    const r = await s(loc, false);
    expect(r.tipo).toBe("remoto");
    if (r.tipo !== "remoto") return;
    expect(r.avance.fechasFichas).toEqual({ [f1]: "2026-12-01", [f2]: "2026-12-04" });
    expect(r.avance.recuerdo).toEqual({ ultimoDia: "2026-12-06", hechos: [`${f1}@1`, `${f2}@1`] });
    expect(r.subir).toBe(true);
  });
  it("subir: lleva la unión de fechas y recuerdo, también con el servidor vacío", async () => {
    const rem = { ...remoto, escuchadas: [], fechasFichas: { [f1]: "2026-12-03" }, recuerdo: { hechos: [`${f1}@1`] } };
    const loc = { ...local, escuchadas: ["a"], fechasFichas: { [f2]: "2026-12-04" }, recuerdo: { ultimoDia: "2026-12-06", hechos: [`${f2}@3`] } };
    simular(rem);
    const { sincronizar: s } = await import("@/components/casa/avance");
    const r = await s(loc, true);
    expect(r.tipo).toBe("subir");
    if (r.tipo !== "subir") return;
    expect(r.fechasFichas).toEqual({ [f1]: "2026-12-03", [f2]: "2026-12-04" });
    expect(r.recuerdo).toEqual({ ultimoDia: "2026-12-06", hechos: [`${f1}@1`, `${f2}@3`] });
    simular(null);
    const { sincronizar: s2 } = await import("@/components/casa/avance");
    const v = await s2(loc, true);
    expect(v.tipo === "subir" && v.fechasFichas).toEqual(loc.fechasFichas);
    expect(v.tipo === "subir" && v.recuerdo).toEqual(loc.recuerdo);
  });
  it("sin nada local nuevo no pide subir", async () => {
    simular(remoto);
    const { sincronizar: s } = await import("@/components/casa/avance");
    const r = await s(remoto, false);
    expect(r.tipo === "remoto" && r.subir).toBe(false);
  });
});

describe("fusionar fechas y recuerdo", () => {
  const [f1, f2] = todasLasFichas(LIVING);
  it("gana la fecha más antigua, los hechos se unen y ultimoDia es el máximo", () => {
    const local = { ...avanceInicial(), fichas: [f1, f2], fechasFichas: { [f1]: "2026-12-02", [f2]: "2026-12-05" }, recuerdo: { ultimoDia: "2026-12-04", hechos: [`${f1}@1`] } };
    const remoto = { ...avanceInicial(), fichas: [f1], fechasFichas: { [f1]: "2026-12-01" }, recuerdo: { ultimoDia: "2026-12-06", hechos: [`${f1}@1`, `${f1}@3`] } };
    const f = fusionar(local, remoto, false);
    expect(f.fechasFichas).toEqual({ [f1]: "2026-12-01", [f2]: "2026-12-05" });
    expect(f.recuerdo).toEqual({ ultimoDia: "2026-12-06", hechos: [`${f1}@1`, `${f1}@3`] });
  });
  it("sin ultimoDia en ningún lado no lo inventa", () => {
    expect(fusionar(avanceInicial(), avanceInicial(), false).recuerdo).toEqual({ hechos: [] });
  });
});

describe("fechas de fichas y recuerdo", () => {
  it("avance viejo sin fechas", () => {
    const a = validarAvance({ fichas: ["sha1_fa1"] });
    expect(a.fichas).toEqual(["sha1_fa1"]);
    expect(a.fechasFichas).toEqual({});
    expect(a.recuerdo).toEqual({ hechos: [] });
  });
  it("fechas inválidas se descartan", () => {
    const a = validarAvance({
      fichas: ["sha1_fa1"],
      fechasFichas: { sha1_fa1: "2026-12-01", inventada: "2026-12-01", dian4_shi4: "ayer" },
    });
    expect(a.fechasFichas).toEqual({ sha1_fa1: "2026-12-01" });
  });
  it("una fecha de ficha que no está en fichas se descarta", () => {
    expect(validarAvance({ fichas: [], fechasFichas: { sha1_fa1: "2026-12-01" } }).fechasFichas).toEqual({});
  });
  it("una fecha imposible se descarta", () => {
    expect(validarAvance({ fichas: ["sha1_fa1"], fechasFichas: { sha1_fa1: "2026-02-31" } }).fechasFichas).toEqual({});
  });
  it("recuerdo valida hechos y ultimoDia", () => {
    const a = validarAvance({
      recuerdo: { ultimoDia: "2026-12-05", hechos: ["sha1_fa1@1", "sha1_fa1@3", "sha1_fa1@7", "sha1_fa1@2", "inventada@1", "sha1_fa1@1", 5] },
    });
    expect(a.recuerdo).toEqual({ ultimoDia: "2026-12-05", hechos: ["sha1_fa1@1", "sha1_fa1@3", "sha1_fa1@7"] });
    expect(validarAvance({ recuerdo: { ultimoDia: "hoy", hechos: [] } }).recuerdo).toEqual({ hechos: [] });
  });
});
