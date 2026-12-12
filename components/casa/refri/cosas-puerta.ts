/**
 * Lo que hay pegado en la puerta del refri, por fuera: dónde parte cada cosa (centro, en % de la puerta), su ancho
 * (% del ancho de la puerta) y lo que dice la vaca al tocarla. Todas las frases ya están grabadas en
 * `public/audio/cocina/`: para agregar una cosa, usar una palabra que tenga audio o grabarla (docs/audios.md).
 */
import type { Silaba } from "@/lib/silabas";
import { NOMBRES_COMIDA, type ComidaId } from "../cocina/datos";
import { HUA, MAO, NI_HAO, ZHAO_PIAN, ZHE_SHI } from "../cocina/frases";

export type TipoCosa = "familia" | "gato" | "flor" | "nihao" | "iman";
export interface CosaPuerta {
  id: string;
  tipo: TipoCosa;
  frase: Silaba[];
  x: number;
  y: number;
  ancho: number;
  /** Solo los imanes de comida: qué dibujo llevan. */
  comida?: ComidaId;
}

const iman = (comida: ComidaId, x: number, y: number): CosaPuerta => ({
  id: comida, tipo: "iman", comida, frase: NOMBRES_COMIDA[comida], x, y, ancho: 15,
});

export const COSAS_PUERTA: readonly CosaPuerta[] = [
  { id: "familia", tipo: "familia", frase: [...ZHE_SHI, ...ZHAO_PIAN], x: 25, y: 17, ancho: 41 },
  { id: "gato", tipo: "gato", frase: [...ZHE_SHI, ...MAO], x: 64, y: 18, ancho: 27 },
  { id: "flor", tipo: "flor", frase: HUA, x: 20, y: 48, ancho: 27 },
  { id: "nihao", tipo: "nihao", frase: NI_HAO, x: 61, y: 76, ancho: 31 },
  iman("pingguo", 43, 39),
  iman("xigua", 44, 56),
  iman("xiangjiao", 15, 70),
  iman("caomei", 35, 72),
];

/** La lista de compras: cada línea se toca (y sale adentro del refri). */
export const LISTA: readonly ComidaId[] = ["niunai", "jidan", "mianbao", "mi"];
