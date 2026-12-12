import { S, type Silaba } from "@/lib/silabas";
import { ACOPLADOS, ESTADO_INICIAL, type EstadoCocina, type ObjetoId } from "./datos";

export type Anim =
  | "llenar" | "servirTe" | "beber" | "tomar" | "comer" | "lavar"
  | "abrir" | "cerrar" | "cortar" | "cocinar" | "servirArroz" | "sacar"
  | "servirCafe" | "encender" | "apagar" | "abrirVentana" | "cerrarVentana" | "abrirTarro" | "sentarse" | "llamar" | "mirarPuerta";

export interface Accion {
  verbo: Silaba[];
  icono: string;
  frase: Silaba[];
  anim: Anim;
  lugar?: "fregadero";
  objeto?: ObjetoId;
  sfx: string;
  cambia?: Partial<EstadoCocina>;
  /** Usa la animación de la casa aunque `GESTO_DE[anim]` exista (sin primer plano). */
  sinGesto?: true;
}

type Extra = Partial<Pick<Accion, "lugar" | "objeto" | "cambia" | "sinGesto">> & { sfx: string };
const A = (verbo: Silaba[], icono: string, frase: Silaba[], anim: Anim, extra: Extra): Accion => ({
  verbo, icono, frase, anim, ...extra,
});

const XI = S("洗", "xǐ", "3");
const NA = S("拿", "ná", "2");
const CHI = S("吃", "chī", "1");
const HE = S("喝", "hē", "1");
const KAN = S("看", "kàn", "4");

/** Qué se come según la hora: 5–10 desayuno, 11–15 almuerzo, el resto cena. */
export const comidaDeLaHora = (h: number) => (h >= 5 && h < 11 ? "早饭" : h >= 11 && h < 16 ? "午饭" : "晚饭");
const FRASE_COMIDA: Record<string, Silaba[]> = {
  "早饭": S("我吃早饭", "wǒ chī zǎo fàn", "3134"),
  "午饭": S("我吃午饭", "wǒ chī wǔ fàn", "3134"),
  "晚饭": S("我吃晚饭", "wǒ chī wǎn fàn", "3134"),
};

export function acciones(id: ObjetoId, E: EstadoCocina, hora = 12): Accion[] {
  const e = E[id];
  switch (id) {
    case "beizi":
      if (e === "vacio")
        return [
          A(S("倒水", "dào shuǐ", "43"), "🚰", S("我倒水", "wǒ dào shuǐ", "343"), "llenar", { lugar: "fregadero", sfx: "tragos", cambia: { beizi: "agua" } }),
          A(S("倒茶", "dào chá", "42"), "🫖", S("我倒茶", "wǒ dào chá", "342"), "servirTe", { sfx: "tragos", cambia: { beizi: "te" } }),
        ];
      if (e === "agua")
        return [A(HE, "🥤", S("我喝水", "wǒ hē shuǐ", "313"), "beber", { sfx: "tragos", cambia: { beizi: "sucio" } })];
      if (e === "te")
        return [A(S("喝茶", "hē chá", "12"), "🍵", S("我喝茶", "wǒ hē chá", "312"), "beber", { sfx: "tragos", cambia: { beizi: "sucio" } })];
      return [A(XI, "🫧", S("我洗杯子", "wǒ xǐ bēi zi", "3315"), "lavar", { lugar: "fregadero", sfx: "pop-burbuja", cambia: { beizi: "vacio" } })];
    case "chahu":
      return E.beizi === "vacio"
        ? [A(S("倒茶", "dào chá", "42"), "🫖", S("我倒茶", "wǒ dào chá", "342"), "servirTe", { sfx: "tragos", cambia: { beizi: "te" } })]
        : [];
    case "wan":
      if (e === "vacio")
        return E.guo === "cocido"
          ? [A(S("盛饭", "chéng fàn", "24"), "🍚", S("我盛饭", "wǒ chéng fàn", "324"), "servirArroz", { sfx: "whoosh", cambia: { wan: "lleno", guo: "sucio" } })]
          : [A(NA, "✋", S("我拿着碗", "wǒ ná zhe wǎn", "3253"), "tomar", { sfx: "whoosh" })];
      if (e === "lleno")
        return [A(S("吃饭", "chī fàn", "14"), "😋", FRASE_COMIDA[comidaDeLaHora(hora)], "comer", { sfx: "nam", cambia: { wan: "sucio" } })];
      return [A(XI, "🫧", S("我洗碗", "wǒ xǐ wǎn", "333"), "lavar", { lugar: "fregadero", sfx: "pop-burbuja", cambia: { wan: "vacio" } })];
    case "guo":
      if (e === "vacio")
        return [A(S("做饭", "zuò fàn", "44"), "🔥", S("我做饭", "wǒ zuò fàn", "344"), "cocinar", { sfx: "brillo", cambia: { guo: "cocido" } })];
      if (e === "cocido")
        return E.wan === "vacio"
          ? [A(S("盛饭", "chéng fàn", "24"), "🍚", S("我盛饭", "wǒ chéng fàn", "324"), "servirArroz", { objeto: "wan", sfx: "whoosh", cambia: { wan: "lleno", guo: "sucio" } })]
          : [];
      return [A(XI, "🫧", S("我洗锅", "wǒ xǐ guō", "331"), "lavar", { lugar: "fregadero", sfx: "pop-burbuja", cambia: { guo: "vacio" } })];
    case "panzi":
      if (e === "lleno")
        return [A(S("吃饺子", "chī jiǎo zi", "135"), "🥟", S("我吃饺子", "wǒ chī jiǎo zi", "3135"), "comer", { sfx: "nam", cambia: { panzi: "sucio" } })];
      if (e === "sucio")
        return [A(XI, "🫧", S("我洗盘子", "wǒ xǐ pán zi", "3325"), "lavar", { lugar: "fregadero", sfx: "pop-burbuja", cambia: { panzi: "limpio" } })];
      return [A(NA, "✋", S("我拿着盘子", "wǒ ná zhe pán zi", "32525"), "tomar", { sfx: "whoosh" })];
    case "kuaizi":
      return [A(NA, "✋", S("我拿着筷子", "wǒ ná zhe kuài zi", "32545"), "tomar", { sfx: "whoosh" })];
    case "pingguo":
      if (e === "sucio")
        return [A(XI, "🫧", S("我洗苹果", "wǒ xǐ píng guǒ", "3323"), "lavar", { lugar: "fregadero", sfx: "pop-burbuja", cambia: { pingguo: "limpio" } })];
      if (e === "limpio")
        return [
          A(CHI, "😋", S("我吃苹果", "wǒ chī píng guǒ", "3123"), "comer", { sfx: "nam", cambia: { pingguo: "nada" } }),
          A(S("切", "qiē", "1"), "🔪", S("我切苹果", "wǒ qiē píng guǒ", "3123"), "cortar", { sfx: "golpe", cambia: { pingguo: "cortado" } }),
        ];
      if (e === "cortado")
        return [A(CHI, "😋", S("我吃苹果", "wǒ chī píng guǒ", "3123"), "comer", { sfx: "nam", cambia: { pingguo: "nada" } })];
      return [];
    case "bingxiang": {
      if (e === "cerrado")
        return [
          A(S("打开", "dǎ kāi", "31"), "🚪", S("我打开冰箱", "wǒ dǎ kāi bīng xiāng", "33111"), "abrir", { sfx: "whoosh", cambia: { bingxiang: "abierto" } }),
          // 看: el refri por fuera, de cerca (imanes, fotos, la lista)
          A(KAN, "👀", KAN, "mirarPuerta", { sfx: "pop" }),
        ];
      const l: Accion[] = [];
      if (E.pingguo === "nada")
        l.push(A(S("拿苹果", "ná píng guǒ", "223"), "🍎", S("我拿苹果", "wǒ ná píng guǒ", "3223"), "sacar", { objeto: "pingguo", sfx: "whoosh", cambia: { pingguo: "sucio" } }));
      if (E.panzi === "limpio")
        l.push(A(S("拿饺子", "ná jiǎo zi", "235"), "🥟", S("我拿饺子", "wǒ ná jiǎo zi", "3235"), "sacar", { objeto: "panzi", sfx: "whoosh", cambia: { panzi: "lleno" } }));
      l.push(A(S("关上", "guān shang", "15"), "👋", S("我关上冰箱", "wǒ guān shang bīng xiāng", "31511"), "cerrar", { sfx: "golpe", cambia: { bingxiang: "cerrado" } }));
      return l;
    }
    case "kafeibei":
      if (e === "vacio")
        return [A(S("倒咖啡", "dào kā fēi", "411"), "☕", S("我倒咖啡", "wǒ dào kā fēi", "3411"), "servirCafe", { sfx: "tragos", cambia: { kafeibei: "cafe" } })];
      if (e === "cafe")
        return [A(S("喝咖啡", "hē kā fēi", "111"), "😋", S("我喝咖啡", "wǒ hē kā fēi", "3111"), "beber", { sfx: "tragos", sinGesto: true, cambia: { kafeibei: "sucio" } })];
      return [A(XI, "🫧", S("我洗咖啡杯", "wǒ xǐ kā fēi bēi", "33111"), "lavar", { lugar: "fregadero", sfx: "pop-burbuja", cambia: { kafeibei: "vacio" } })];
    case "deng":
      return e === "encendida"
        ? [A(S("关灯", "guān dēng", "11"), "🌙", S("我关灯", "wǒ guān dēng", "311"), "apagar", { sfx: "golpe", cambia: { deng: "apagada" } })]
        : [A(S("开灯", "kāi dēng", "11"), "💡", S("我开灯", "wǒ kāi dēng", "311"), "encender", { sfx: "brillo", cambia: { deng: "encendida" } })];
    case "chuanghu":
      return e === "cerrada"
        ? [A(S("打开", "dǎ kāi", "31"), "🪟", S("我打开窗户", "wǒ dǎ kāi chuāng hu", "33115"), "abrirVentana", { sfx: "whoosh", cambia: { chuanghu: "abierta" } })]
        : [A(S("关上", "guān shang", "15"), "👋", S("我关上窗户", "wǒ guān shang chuāng hu", "31515"), "cerrarVentana", { sfx: "golpe", cambia: { chuanghu: "cerrada" } })];
    case "lajitong":
      return [A(S("打开", "dǎ kāi", "31"), "🗑️", S("我打开垃圾桶", "wǒ dǎ kāi lā jī tǒng", "331113"), "abrirTarro", { sfx: "whoosh" })];
    case "yizi":
      return [A(S("坐", "zuò", "4"), "🪑", S("我坐下", "wǒ zuò xià", "344"), "sentarse", { sfx: "pop" })];
    case "shouji":
      return [A(S("打电话", "dǎ diàn huà", "344"), "📞", S("我打电话", "wǒ dǎ diàn huà", "3344"), "llamar", { sfx: "pop" })];
    case "zhuozi":
    case "mao":
      return [];
  }
  return [];
}

export function aplicar(e: EstadoCocina, a: Accion): EstadoCocina {
  return { ...e, ...a.cambia };
}

const OBJETO_IDS = ACOPLADOS;
const clave = (e: EstadoCocina) => OBJETO_IDS.map((k) => e[k]).join("|");

/** BFS desde ESTADO_INICIAL aplicando toda acción de los 8 acoplados (los nuevos quedan en su inicial); sin repetidos. */
export function estadosAlcanzables(): EstadoCocina[] {
  const vistos = new Map<string, EstadoCocina>([[clave(ESTADO_INICIAL), ESTADO_INICIAL]]);
  const cola: EstadoCocina[] = [ESTADO_INICIAL];
  while (cola.length) {
    const e = cola.shift()!;
    for (const id of OBJETO_IDS) {
      for (const a of acciones(id, e)) {
        const n = aplicar(e, a);
        const k = clave(n);
        if (!vistos.has(k)) {
          vistos.set(k, n);
          cola.push(n);
        }
      }
    }
  }
  return [...vistos.values()];
}
