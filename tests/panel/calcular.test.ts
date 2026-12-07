import { calcularPanel, desdeDe, INICIO_LIMPIO, type FilaEvento } from "@/lib/panel/calcular";

let n = 0;
function fila(sesion: string, nombre: string, datos: Record<string, unknown> | null = null): FilaEvento {
  n++;
  return { sesion, nombre, datos, creado: new Date(Date.UTC(2026, 11, 1, 0, n)).toISOString() };
}

test("sin filas: todo en cero, sin NaN y con pocos datos", () => {
  const p = calcularPanel([]);
  expect(p.usuarios).toEqual({ entraron: 0, tocaron: 0, porOrigen: [] });
  expect(p.aprendizaje[7]).toEqual({ casos: 0, porcentaje: null, pocosDatos: true });
  expect(p.aprendizaje[1]).toEqual({ casos: 0, porcentaje: null, pocosDatos: true });
  expect(p.embudo.map((e) => e.paso)).toEqual(["entrar", "tocar_objeto", "living_completo", "dejar_correo"]);
  for (const e of p.embudo) {
    expect(e.sesiones).toBe(0);
    expect(e.pasa).toBeNull();
  }
  expect(p.disposicion).toEqual({ avisame: 0, correos: 0 });
});

test("3 entran y 2 tocan (una con tocar_objeto, otra solo con ficha_ganada)", () => {
  const p = calcularPanel([
    fila("a", "entrar", { origen: "v1" }),
    fila("b", "entrar", { origen: "v1" }),
    fila("c", "entrar", { origen: "v1" }),
    fila("a", "tocar_objeto", { objeto: "taza" }),
    fila("a", "tocar_objeto", { objeto: "plato" }),
    fila("b", "ficha_ganada", { ficha: "x" }),
  ]);
  expect(p.usuarios.entraron).toBe(3);
  expect(p.usuarios.tocaron).toBe(2);
  expect(p.embudo[0]).toEqual({ paso: "entrar", sesiones: 3, pasa: null, pocosDatos: false });
  expect(p.embudo[1].sesiones).toBe(2);
  expect(p.embudo[1].pasa).toBeCloseTo(2 / 3);
  expect(p.embudo[2]).toEqual({ paso: "living_completo", sesiones: 0, pasa: 0, pocosDatos: true });
  expect(p.embudo[3]).toEqual({ paso: "dejar_correo", sesiones: 0, pasa: null, pocosDatos: true });
});

test("living_completo solo cuenta cuarto_completo del living; correos son sesiones", () => {
  const p = calcularPanel([
    fila("a", "entrar"),
    fila("a", "ficha_ganada"),
    fila("a", "cuarto_completo", { cuarto: "living" }),
    fila("b", "entrar"),
    fila("b", "ficha_ganada"),
    fila("b", "cuarto_completo", { cuarto: "cocina" }),
    fila("a", "dejar_correo"),
    fila("a", "dejar_correo"),
  ]);
  expect(p.embudo[2]).toEqual({ paso: "living_completo", sesiones: 1, pasa: 0.5, pocosDatos: true });
  expect(p.embudo[3]).toEqual({ paso: "dejar_correo", sesiones: 1, pasa: 1, pocosDatos: true });
  expect(p.disposicion.correos).toBe(1);
});

test("respuestas con dias 2, 4 y 9 caen en los tramos 1, 3 y 7", () => {
  const p = calcularPanel([
    fila("a", "recuerdo_respuesta", { ficha: "f", dias: 2, acierto: true }),
    fila("a", "recuerdo_respuesta", { ficha: "f", dias: 4, acierto: false }),
    fila("a", "recuerdo_respuesta", { ficha: "f", dias: 9, acierto: true }),
    fila("a", "recuerdo_respuesta", { ficha: "f", dias: 0, acierto: true }),
    fila("a", "recuerdo_respuesta", { ficha: "f", acierto: true }),
  ]);
  expect(p.aprendizaje[1]).toEqual({ casos: 1, porcentaje: 100, pocosDatos: true });
  expect(p.aprendizaje[3]).toEqual({ casos: 1, porcentaje: 0, pocosDatos: true });
  expect(p.aprendizaje[7]).toEqual({ casos: 1, porcentaje: 100, pocosDatos: true });
});

test("30 respuestas en el tramo 7 ya no son pocos datos", () => {
  const filas = Array.from({ length: 30 }, (_, i) =>
    fila(`s${i}`, "recuerdo_respuesta", { ficha: "f", dias: 7, acierto: i < 21 }),
  );
  const p = calcularPanel(filas);
  expect(p.aprendizaje[7].casos).toBe(30);
  expect(p.aprendizaje[7].pocosDatos).toBe(false);
  expect(p.aprendizaje[7].porcentaje).toBeCloseTo(70);
});

test("dos entrar de la misma sesión cuentan 1", () => {
  const p = calcularPanel([fila("a", "entrar", { origen: "v1" }), fila("a", "entrar", { origen: "v1" })]);
  expect(p.usuarios.entraron).toBe(1);
  expect(p.embudo[0].sesiones).toBe(1);
});

test("porOrigen agrupa por datos.origen, sin dato aparte y ordenado por entraron", () => {
  const p = calcularPanel([
    fila("a", "entrar", { origen: "cafe" }),
    fila("b", "entrar", { origen: "te" }),
    fila("c", "entrar", { origen: "te" }),
    fila("d", "entrar"),
    fila("b", "ficha_ganada"),
    fila("d", "tocar_objeto"),
  ]);
  expect(p.usuarios.porOrigen).toEqual([
    { origen: "te", entraron: 2, tocaron: 1 },
    { origen: "cafe", entraron: 1, tocaron: 0 },
    { origen: "sin dato", entraron: 1, tocaron: 1 },
  ]);
});

test("avisame cuenta eventos avisame_casa_te", () => {
  const p = calcularPanel([fila("a", "avisame_casa_te"), fila("a", "avisame_casa_te"), fila("b", "avisame_casa_te")]);
  expect(p.disposicion.avisame).toBe(3);
});

test("desdeDe: nunca cuenta antes del inicio limpio (8 dic. 2026, hora de Chile)", () => {
  expect(INICIO_LIMPIO.toISOString()).toBe("2026-12-08T03:00:00.000Z");
  const ahora = new Date("2026-12-10T12:00:00Z");
  expect(desdeDe("7d", ahora)?.toISOString()).toBe("2026-12-08T03:00:00.000Z");
  expect(desdeDe("30d", ahora)?.toISOString()).toBe("2026-12-08T03:00:00.000Z");
  expect(desdeDe("todo", ahora)?.toISOString()).toBe("2026-12-08T03:00:00.000Z");
  const despues = new Date("2027-01-31T12:00:00Z");
  expect(desdeDe("7d", despues)?.toISOString()).toBe("2027-01-24T12:00:00.000Z");
});

test("desdeDe: 7d y 30d restan días; todo no tiene límite", () => {
  const ahora = new Date("2026-12-06T12:00:00Z");
  expect(desdeDe("7d", ahora, null)?.toISOString()).toBe("2026-11-29T12:00:00.000Z");
  expect(desdeDe("30d", ahora, null)?.toISOString()).toBe("2026-11-06T12:00:00.000Z");
  expect(desdeDe("todo", ahora, null)).toBeNull();
});

test("embudo: pocos datos si el paso anterior tiene menos de 30 sesiones", () => {
  const filas: FilaEvento[] = [];
  for (let i = 0; i < 30; i++) filas.push(fila(`e${i}`, "entrar"));
  for (let i = 0; i < 29; i++) filas.push(fila(`e${i}`, "tocar_objeto"));
  const p = calcularPanel(filas);
  // base 30 → ya no son pocos datos
  expect(p.embudo[1]).toEqual({ paso: "tocar_objeto", sesiones: 29, pasa: 29 / 30, pocosDatos: false });
  // base 29 → pocos datos
  expect(p.embudo[2].pocosDatos).toBe(true);
  expect(p.embudo[2].pasa).toBe(0);
});

test("embudo: el primer paso y la base cero no dan NaN y marcan bien los pocos datos", () => {
  const p = calcularPanel([]);
  expect(p.embudo[0]).toEqual({ paso: "entrar", sesiones: 0, pasa: null, pocosDatos: false });
  for (const e of p.embudo.slice(1)) {
    expect(e.pasa).toBeNull();
    expect(e.pocosDatos).toBe(true);
  }
});
