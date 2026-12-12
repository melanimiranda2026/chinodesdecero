import { S, type Silaba } from "@/lib/silabas";
import { MUEBLES, proyectar, type Punto } from "./iso";

export type ObjetoId =
  | "beizi" | "wan" | "panzi" | "kuaizi" | "pingguo" | "bingxiang" | "guo" | "chahu"
  | "kafeibei" | "deng" | "chuanghu" | "lajitong" | "yizi" | "zhuozi" | "shouji" | "mao";

/** Comida que hay dentro del refri (primer plano del refri). */
export type ComidaId =
  | "pingguo" | "xiangjiao" | "xigua" | "caomei" | "huluobo" | "xihongshi" | "tudou"
  | "xilanhua" | "mogu" | "niunai" | "jidan" | "mianbao" | "mi";
export const COMIDAS: readonly ComidaId[] = [
  "pingguo", "xiangjiao", "xigua", "caomei", "huluobo", "xihongshi", "tudou",
  "xilanhua", "mogu", "niunai", "jidan", "mianbao", "mi",
];

/** Nombre de cada comida del refri. */
export const NOMBRES_COMIDA: Record<ComidaId, Silaba[]> = {
  pingguo: S("苹果", "píng guǒ", "23"),
  xiangjiao: S("香蕉", "xiāng jiāo", "11"),
  xigua: S("西瓜", "xī guā", "11"),
  caomei: S("草莓", "cǎo méi", "32"),
  huluobo: S("胡萝卜", "hú luó bo", "225"),
  xihongshi: S("西红柿", "xī hóng shì", "124"),
  tudou: S("土豆", "tǔ dòu", "34"),
  xilanhua: S("西兰花", "xī lán huā", "121"),
  mogu: S("蘑菇", "mó gu", "25"),
  niunai: S("牛奶", "niú nǎi", "23"),
  jidan: S("鸡蛋", "jī dàn", "14"),
  mianbao: S("面包", "miàn bāo", "41"),
  mi: S("米", "mǐ", "3"),
};

export type EstadoCocina = Record<ObjetoId, string>;

export const ESTADO_INICIAL: EstadoCocina = {
  beizi: "vacio", wan: "vacio", panzi: "lleno", kuaizi: "limpio",
  pingguo: "sucio", bingxiang: "cerrado", guo: "vacio", chahu: "lleno",
  kafeibei: "vacio", deng: "encendida", chuanghu: "cerrada", lajitong: "cerrado",
  yizi: "libre", zhuozi: "fijo", shouji: "fijo", mao: "refri",
};

/** Los 8 de siempre: sus estados se validan juntos (el espacio alcanzable es su producto, 864). */
export const ACOPLADOS: readonly ObjetoId[] = [
  "beizi", "wan", "panzi", "kuaizi", "pingguo", "bingxiang", "guo", "chahu",
];

/** Estados posibles de cada objeto (un test los compara con `estadosAlcanzables()` para los acoplados). */
export const VALORES: Record<ObjetoId, readonly string[]> = {
  beizi: ["vacio", "agua", "te", "sucio"],
  wan: ["vacio", "lleno", "sucio"],
  panzi: ["lleno", "sucio", "limpio"],
  kuaizi: ["limpio"],
  pingguo: ["sucio", "limpio", "cortado", "nada"],
  bingxiang: ["cerrado", "abierto"],
  guo: ["vacio", "cocido", "sucio"],
  chahu: ["lleno"],
  kafeibei: ["vacio", "cafe", "sucio"],
  deng: ["encendida", "apagada"],
  chuanghu: ["cerrada", "abierta"],
  lajitong: ["cerrado"],
  yizi: ["libre"],
  zhuozi: ["fijo"],
  shouji: ["fijo"],
  mao: ["refri", "mesa", "lajitong", "chuanghu"],
};

/**
 * Dónde está cada cosa, en coordenadas del cuarto isométrico (ver `iso.ts`): `en` es el punto donde el objeto
 * se apoya (u, v, altura de la superficie), `pie` es donde se para la vaca para usarlo y `alzar` cuánto sube el
 * centro del cuadro de arte sobre el punto de apoyo (en fracción de `w`). x, y salen de ahí.
 */
const LUGARES: Record<ObjetoId, { en: [number, number, number]; pie: [number, number]; w: number; alzar?: number; fijo?: boolean; zona?: boolean }> = {
  // la zona de la mesa va primero: se dibuja debajo de lo que hay sobre ella
  zhuozi: { en: [1.5, 7.7, MUEBLES.mesa.alto], pie: [2.9, 8.45], w: 300, alzar: 0.05, fijo: true, zona: true },
  pingguo: { en: [0.9, 4.7, MUEBLES.mesonIzq.alto], pie: [2.6, 4.7], w: 48 },
  guo: { en: [2.75, 0.8, MUEBLES.mesonDer.alto], pie: [2.75, 2.6], w: 84 },
  // adelante en el mesón: más atrás la taparía el refri
  chahu: { en: [4.35, 1.35, MUEBLES.mesonDer.alto], pie: [4.35, 2.6], w: 64 },
  beizi: { en: [1.25, 1.95, MUEBLES.mesonIzq.alto], pie: [2.6, 1.95], w: 48 },
  // en la mesa, a 1.5 de distancia: a 360 px de ancho, las zonas para tocar (44 px) no se pisan
  wan: { en: [0.85, 6.2, MUEBLES.mesa.alto], pie: [2.7, 6.2], w: 58 },
  panzi: { en: [0.95, 7.7, MUEBLES.mesa.alto], pie: [2.7, 7.7], w: 72 },
  kuaizi: { en: [0.85, 9.2, MUEBLES.mesa.alto], pie: [2.7, 9.2], w: 60 },
  bingxiang: { en: [7.1, 0.95, 0], pie: [7.1, 2.7], w: 300, alzar: 0.327, fijo: true },
  // objetos nuevos: a mano, centros a más de ~70 unidades entre sí y cada `pie` en piso libre
  kafeibei: { en: [1.0, 0.35, MUEBLES.mesonIzq.alto], pie: [2.6, 2.4], w: 48 },
  // el teléfono, sobre el refri (no hay otro hueco libre en los mesones sin pisar el alcance de la manzana)
  shouji: { en: [6.55, 0.9, MUEBLES.refri.alto + 0.35], pie: [6.55, 2.7], w: 36 },
  deng: { en: [1.2, 6.4, 5.0], pie: [2.7, 6.4], w: 56, alzar: 0.4, fijo: true },
  chuanghu: { en: [0, 7.9, 3.6], pie: [2.7, 7.9], w: 150, alzar: 0.3, fijo: true },
  lajitong: { en: [9.4, 3.6, 0], pie: [8.4, 4.4], w: 64, fijo: true },
  yizi: { en: [3.4, 8.2, 0], pie: [3.9, 9.2], w: 70, fijo: true },
  mao: { en: [8.1, 1.0, MUEBLES.refri.alto], pie: [8.1, 2.7], w: 56, fijo: true },
};

const NOMBRES: Record<ObjetoId, Silaba[]> = {
  beizi: S("杯子", "bēi zi", "15"),
  wan: S("碗", "wǎn", "3"),
  panzi: S("盘子", "pán zi", "25"),
  kuaizi: S("筷子", "kuài zi", "45"),
  pingguo: S("苹果", "píng guǒ", "23"),
  bingxiang: S("冰箱", "bīng xiāng", "11"),
  guo: S("锅", "guō", "1"),
  chahu: S("茶壶", "chá hú", "22"),
  kafeibei: S("咖啡杯", "kā fēi bēi", "111"),
  deng: S("灯", "dēng", "1"),
  chuanghu: S("窗户", "chuāng hu", "15"),
  lajitong: S("垃圾桶", "lā jī tǒng", "113"),
  yizi: S("椅子", "yǐ zi", "35"),
  zhuozi: S("桌子", "zhuō zi", "15"),
  shouji: S("手机", "shǒu jī", "31"),
  mao: S("猫", "māo", "1"),
};

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Centro del cuadro de arte de cada objeto (unidades del cuarto) y su ancho. */
export const OBJETOS: Record<
  ObjetoId,
  { nombre: Silaba[]; x: number; y: number; w: number; fijo?: boolean; zona?: boolean; apoyo: Punto; pie: Punto }
> = Object.fromEntries(
  (Object.keys(LUGARES) as ObjetoId[]).map((id) => {
    const l = LUGARES[id];
    const apoyo = proyectar(...l.en);
    const pie = proyectar(l.pie[0], l.pie[1]);
    const o = {
      nombre: NOMBRES[id], x: r1(apoyo.x), y: r1(apoyo.y - l.w * (l.alzar ?? 0.25)), w: l.w,
      apoyo: { x: r1(apoyo.x), y: r1(apoyo.y) }, pie: { x: r1(pie.x), y: r1(pie.y) },
      ...(l.fijo ? { fijo: true } : {}),
      ...(l.zona ? { zona: true } : {}),
    };
    return [id, o];
  }),
) as never;

/** El hueco del lavaplatos (donde se lava) y donde se para la vaca para usarlo. */
const L = MUEBLES.lavaplatos;
export const FREGADERO = (() => {
  const p = proyectar((L.u0 + L.u1) / 2, (L.v0 + L.v1) / 2, MUEBLES.mesonIzq.alto - 0.1);
  return { x: r1(p.x), y: r1(p.y) };
})();
export const PIE_FREGADERO = (() => {
  const p = proyectar(2.6, (L.v0 + L.v1) / 2);
  return { x: r1(p.x), y: r1(p.y) };
})();

export type Rel = { dx: number; dy: number };

/** Punto `rel` desplazado desde `base` (unidades del cuarto). */
export const junto = (base: { x: number; y: number }, rel: Rel) => ({ x: base.x + rel.dx, y: base.y + rel.dy });

/**
 * ANCLAS de los efectos: de dónde sale el agua, dónde se sirve el té, por dónde sale la manzana…
 * Si se redibuja el arte, solo se ajustan estos números; ninguna animación depende del dibujo.
 * Los relativos (`dx`, `dy`) se miden desde el centro del objeto, o desde las patas de la vaca.
 */
export const ANCLAS = {
  /** Chorro de la llave del fregadero (absoluto). */
  llave: (() => { const p = proyectar(0.75, 3, 3.05); return { x: r1(p.x), y: r1(p.y) }; })(),
  /** Donde se deja un objeto para lavarlo (relativo a FREGADERO). */
  enFregadero: { dx: 0, dy: -8 },
  /** Pico de la tetera (relativo a chahu). */
  picoTetera: { dx: 24, dy: -6 },
  /** Donde se pone el vaso para servir té (relativo a chahu). */
  bajoPicoTetera: { dx: 30, dy: 14 },
  /** Donde va el bol para servir arroz (relativo a guo). */
  bajoOlla: { dx: -44, dy: 30 },
  /** De donde cae el arroz al servir (relativo a guo). */
  bocaOlla: { dx: -18, dy: -6 },
  /** Por donde sale algo del refri (relativo a bingxiang). */
  salidaRefri: { dx: -60, dy: 10 },
  /** La vaca sostiene algo para beber o tomar (relativo a sus patas). */
  manoVaca: { dx: 31, dy: -92 },
  /** La vaca acerca la comida a la boca (relativo a sus patas). */
  bocaVaca: { dx: 23, dy: -85 },
  /** De donde caen las migas al comer (relativo a sus patas). */
  migasVaca: { dx: 15, dy: -85 },
  /** De donde cae el café al servirlo (relativo a kafeibei). */
  sobreTaza: { dx: 0, dy: -20 },
  /** Las patas de la vaca sentada (relativo a yizi): la silla es más baja que los pisos de la barra. */
  asientoSilla: { dx: 0, dy: 22 },
} as const;
