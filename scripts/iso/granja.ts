/**
 * Texturas y colores de la cocina de granja ("granero rojo"): paleta de la marca (`../marca/paleta.md`),
 * patrones SVG con vetas, paja, cuero y cuadrillé, y un grano de crayón suave. Los patrones están en unidades
 * del viewBox 0 0 1000 1000 (`userSpaceOnUse`), pensados para caras isométricas sesgadas.
 */
import type { Colores } from "./dibujo";

const CHOCOLATE = "#44120A", PAPEL = "#FFF6EA", CREMA = "#F7D7B3", CREMA_CLARA = "#FCEBD6", BERMELLON = "#C2412D";
const JADE = "#258574", MATCHA = "#B7B666", MATCHA_OSC = "#919146", MENTA = "#58AD92", LAVANDA = "#B7A6DA";
const LAVANDA_OSC = "#7E62B8", NARANJA = "#E59D45", NARANJA_CLARA = "#F2C08A";

/** Los mismos colores con nombre, para dibujar el cuarto sin salir de la paleta. */
export const PALETA_GRANJA = {
  chocolate: CHOCOLATE, papel: PAPEL, crema: CREMA, cremaClara: CREMA_CLARA, bermellon: BERMELLON, jade: JADE, matcha: MATCHA,
  matchaOscuro: MATCHA_OSC, menta: MENTA, lavanda: LAVANDA, lavandaOscura: LAVANDA_OSC, naranja: NARANJA, naranjaClara: NARANJA_CLARA,
} as const;

export const COLORES_PALETA: readonly string[] = [
  CHOCOLATE, PAPEL, CREMA, CREMA_CLARA, BERMELLON, JADE, MATCHA, MATCHA_OSC, MENTA, LAVANDA, LAVANDA_OSC, NARANJA, NARANJA_CLARA,
];

export const GRANJA: {
  tinta: string; mueble: Colores; cubierta: Colores; madera: Colores; tabla: Colores; paja: Colores; cuero: Colores;
} = {
  tinta: CHOCOLATE,
  mueble: { a: BERMELLON, i: BERMELLON, d: BERMELLON },
  cubierta: { a: PAPEL, i: CREMA_CLARA, d: CREMA },
  madera: { a: NARANJA_CLARA, i: NARANJA_CLARA, d: NARANJA },
  tabla: { a: CREMA_CLARA, i: CREMA_CLARA, d: CREMA },
  paja: { a: NARANJA_CLARA, i: NARANJA_CLARA, d: NARANJA },
  cuero: { a: BERMELLON, i: BERMELLON, d: BERMELLON },
};

/** Los patrones y el filtro de grano (uno solo, reutilizado con `filter="url(#grano)"`). */
export function defsGranja(): string[] {
  const veta = (color: string, o: number) => `stroke="${color}" stroke-opacity="${o}" fill="none" stroke-width="1" stroke-linecap="round"`;
  return [
    // tablas de pared: tablones verticales de 26 de ancho, junta chocolate suave y vetas largas
    `<pattern id="granja-tabla" width="26" height="60" patternUnits="userSpaceOnUse"><rect width="26" height="60" fill="${CREMA_CLARA}"/>` +
      `<path d="M0.5 0V60" stroke="${CHOCOLATE}" stroke-opacity="0.22" stroke-width="1.2"/>` +
      `<path d="M7 0C9 18 5 38 8 60M16 0C14 22 18 40 15 60" ${veta(NARANJA_CLARA, 0.55)}/>` +
      `<path d="M21 8C22 20 20 30 21 44" ${veta(CHOCOLATE, 0.1)}/></pattern>`,
    // piso: tablas naranja a lo ancho, junta y vetas
    `<pattern id="granja-piso" width="90" height="26" patternUnits="userSpaceOnUse"><rect width="90" height="26" fill="${NARANJA}"/>` +
      `<path d="M0 0.5H90" stroke="${CHOCOLATE}" stroke-opacity="0.28" stroke-width="1.3"/>` +
      `<path d="M0 8C20 6 34 10 56 8S80 7 90 9M0 18C16 20 38 16 60 18S82 19 90 17" ${veta(NARANJA_CLARA, 0.6)}/>` +
      `<path d="M46 0V26" stroke="${CHOCOLATE}" stroke-opacity="0.16" stroke-width="1"/></pattern>`,
    // paja: briznas inclinadas, naranja clara con trazos naranja
    `<pattern id="granja-paja" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${NARANJA_CLARA}"/>` +
      `<path d="M2 22L8 2M9 24L15 4M17 22L22 6M-2 12L2 0M20 26L26 10" stroke="${NARANJA}" stroke-width="1.6" stroke-linecap="round" fill="none"/>` +
      `<path d="M5 20L10 6M13 20L18 8" ${veta(CREMA_CLARA, 0.7)}/></pattern>`,
    // trenza de canasto: bandas cruzadas de paja y chocolate suave
    `<pattern id="granja-trenza" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${NARANJA_CLARA}"/>` +
      `<path d="M0 4H16M0 12H16" stroke="${NARANJA}" stroke-width="4"/>` +
      `<path d="M4 0V16M12 0V16" stroke="${CREMA}" stroke-width="3" stroke-opacity="0.85"/>` +
      `<path d="M0 8H16M8 0V16" stroke="${CHOCOLATE}" stroke-opacity="0.18" stroke-width="0.9"/></pattern>`,
    // cuadrillé del mantel: líneas bermellón sobre papel, en cruz y translúcidas donde se cruzan
    `<pattern id="granja-cuadrille" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="${PAPEL}"/>` +
      `<rect x="0" width="14" height="28" fill="${BERMELLON}" fill-opacity="0.16"/><rect y="0" width="28" height="14" fill="${BERMELLON}" fill-opacity="0.16"/>` +
      `<path d="M0.5 0V28M0 0.5H28" stroke="${BERMELLON}" stroke-opacity="0.55" stroke-width="1"/></pattern>`,
    // grano de crayón: ruido chocolate muy bajo, recortado a la figura, y borde apenas desplazado
    `<filter id="grano" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="ruido"/>` +
      `<feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0.267  0 0 0 0 0.071  0 0 0 0 0.039  0 0 0 -1.6 1.0" result="tinta"/>` +
      `<feComposite in="tinta" in2="SourceAlpha" operator="in" result="grano"/>` +
      `<feComponentTransfer in="grano" result="suave"><feFuncA type="linear" slope="0.18"/></feComponentTransfer>` +
      `<feMerge result="figura"><feMergeNode in="SourceGraphic"/><feMergeNode in="suave"/></feMerge>` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="3" result="onda"/>` +
      `<feDisplacementMap in="figura" in2="onda" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>`,
  ];
}

/** Los contornos de las primitivas compartidas siguen en el café antiguo; en la granja pasan a chocolate. */
export function entintar(svg: string): string {
  return svg.replace(/#4E2414/gi, CHOCOLATE);
}
