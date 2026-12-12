/**
 * Genera el arte isométrico de la casa como archivos SVG en public/arte/ (cocina/, living/ y casa/: la casa entera).
 * Correr con `npm run arte:generar`. Cada capa es un archivo propio para que se pueda abrir y repintar
 * en Krita (ver docs/arte.md). Las posiciones salen de components/casa/cocina/iso.ts y datos.ts.
 *
 * Si ya existe un PNG o WebP con el mismo nombre (un dibujo a mano), el juego usa ese y no el SVG:
 * este script nunca toca los PNG/WebP.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { ISO, MUEBLES, proyectar } from "../components/casa/cocina/iso";
import { OBJETOS, type ObjetoId } from "../components/casa/cocina/datos";
import { MUEBLES_LIVING, PIEZAS_LIVING, PLANTA_LIVING, SILLA, SILLAS_LIVING, type SillaId } from "../components/casa/living/lugares";
import { PUERTA_ENTRADA, transformCuarto } from "../components/casa/casaEntera";
import { dibujarEscenarios, type Dibujo } from "./escenarios-iso";
import { defsGranja, entintar, GRANJA, PALETA_GRANJA } from "./iso/granja";
import { C, T, L, LOSA, archivo as archivoEn, caja, cara, cilindro, circulo, circuloPared, cojin, cantosParedes, degradado, escribirPartes, f, GROSOR, H, linea, paredesLisas, pisoDeTablas, planta, rectU, rectV, rectZ, trazo, conTrazo, camino, xy, type Colores, type P3 } from "./iso/dibujo";

/** Carpeta de cada cuarto en public/arte/. */
const carpeta = (cuarto: "cocina" | "living" | "casa") => {
  const ruta = join(process.cwd(), "public", "arte", cuarto);
  mkdirSync(ruta, { recursive: true });
  return ruta;
};
const SALIDA = carpeta("cocina");
const SALIDA_LIVING = carpeta("living");
const SALIDA_CASA = carpeta("casa");
const archivo = (nombre: string, vista: [number, number, number, number], px: number, defs: string[], cuerpo: string, salida = SALIDA) =>
  // toda la cocina lleva el contorno chocolate de la marca
  archivoEn(nombre, vista, px, defs, salida === SALIDA ? entintar(cuerpo) : cuerpo, salida);


// =====================================================================================
// EL CUARTO: cocina de granja, "Granero rojo" (docs/superpowers/specs/2026-12-11-cocina-granja-design.md)
// =====================================================================================
const G = PALETA_GRANJA;
/** Sombra y luz: solo transparencias de chocolate y papel. */
const sombraG = (o: number) => `rgba(68,18,10,${o})`;
const luzG = (o: number) => `rgba(255,246,234,${o})`;
/** Superficies grandes de madera, paja y cuero: grano de crayón (un solo filtro, reutilizado). */
const conGrano = (...xs: string[]) => `<g filter="url(#grano)">${xs.join("")}</g>`;

/**
 * Dibujo sobre un plano del cuarto, para que los patrones (tablas, paja, cuadrillé) sigan la perspectiva.
 * Dentro del grupo, x e y son unidades del plano multiplicadas por ISO.A: piso (u, v), pared u = cte (v, z),
 * pared v = cte (u, z).
 */
function enPlano(plano: "z" | "u" | "v", pos: number, cuerpo: string): string {
  const { A, Z, ox, oy } = ISO;
  const k = Z / A;
  const m =
    plano === "z" ? [1, 0.5, -1, 0.5, ox, oy - pos * Z]
    : plano === "v" ? [1, 0.5, 0, -k, ox - pos * A, oy + (pos * A) / 2]
    : [-1, 0.5, 0, -k, ox + pos * A, oy + (pos * A) / 2];
  return `<g transform="matrix(${m.map((n) => Math.round(n * 10000) / 10000).join(" ")})">${cuerpo}</g>`;
}
/** Rectángulo relleno en un plano (s = u o v según el plano, t = v o z), sin contorno: el contorno va con `cara`. */
function rectPlano(plano: "z" | "u" | "v", pos: number, s0: number, s1: number, t0: number, t1: number, fill: string, escala = 1): string {
  const A = ISO.A / escala;
  const rect = `<rect x="${f(s0 * A)}" y="${f(t0 * A)}" width="${f((s1 - s0) * A)}" height="${f((t1 - t0) * A)}" fill="${fill}"/>`;
  // `escala` achica el patrón sin cambiar el tamaño del rectángulo
  return enPlano(plano, pos, escala === 1 ? rect : `<g transform="scale(${escala})">${rect}</g>`);
}
/** Da vuelta el cuarto sobre su esquina del fondo: (u, v) pasa a (v, u). */
const espejo = (s: string) => `<g transform="translate(${2 * ISO.ox} 0) scale(-1 1)">${s}</g>`;
let espejado = false;
/** Un mueble dibujado con las coordenadas de una pared, puesto en la otra (con la sombra del lado correcto). */
function enEspejo(dibujar: () => string[]): string {
  espejado = true;
  const s = dibujar().join("");
  espejado = false;
  return espejo(s);
}
/** Caja de un color con volumen: la cara derecha (u1) más oscura y la de arriba más clara. */
function cajaG(u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, c: Colores, g = 2, sombra = 0.16): string {
  // espejada, la sombra va en la otra cara: al darla vuelta queda otra vez a la derecha, como en todo el cuarto
  if (espejado)
    return (
      caja(u0, u1, v0, v1, z0, z1, { a: c.a, i: c.d, d: c.i }, g) +
      cara([[u0, v1, z0], [u1, v1, z0], [u1, v1, z1], [u0, v1, z1]], sombraG(sombra), 0)
    );
  return (
    caja(u0, u1, v0, v1, z0, z1, c, g) +
    cara([[u1, v0, z0], [u1, v1, z0], [u1, v1, z1], [u1, v0, z1]], sombraG(sombra), 0)
  );
}

function cuarto() {
  const defs: string[] = [...defsGranja()];
  const out: string[] = [];
  /** Partes del cuarto para las capas de Krita (arte-krita/cuarto_cocina.ora): cada una empieza donde se marca. */
  const partes: [string, number][] = [];
  const parte = (nombre: string) => partes.push([nombre, out.length]);
  const madera = GRANJA.madera, mueble = GRANJA.mueble, cubierta = GRANJA.cubierta;

  parte("piso_tablas");
  {
    // sombra suave del diorama sobre el fondo
    defs.push(`<filter id="difuso" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>`);
    out.push(cara([[0, 0, -LOSA], [L + 0.4, 0, -LOSA], [L + 0.4, L + 0.4, -LOSA], [0, L + 0.4, -LOSA]], sombraG(0.2), 0, 'filter="url(#difuso)" transform="translate(10 16)"'));
    // canto de la losa: madera, el lado derecho en sombra
    const losa = [
      cara([[0, L, -LOSA], [L, L, -LOSA], [L, L, 0], [0, L, 0]], G.naranja),
      cara([[L, 0, -LOSA], [L, L, -LOSA], [L, L, 0], [L, 0, 0]], G.naranja),
      cara([[L, 0, -LOSA], [L, L, -LOSA], [L, L, 0], [L, 0, 0]], sombraG(0.32), 0),
      linea([0, L, -LOSA / 2], [L, L, -LOSA / 2], sombraG(0.3), 1.2),
      linea([L, 0, -LOSA / 2], [L, L, -LOSA / 2], sombraG(0.35), 1.2),
    ];
    // piso de tablas naranja a lo largo de u; una hilera sí y otra no corrida, para que las juntas no se alineen
    const A = ISO.A, ancho = 26 / A;
    let tablas = `<rect x="0" y="0" width="${L * A}" height="${L * A}" fill="url(#granja-piso)"/>`;
    for (let v = ancho; v < L; v += 2 * ancho)
      tablas += `<g transform="translate(37 0)"><rect x="-37" y="${f(v * A)}" width="${L * A}" height="${f(Math.min(ancho, L - v) * A)}" fill="url(#granja-piso)"/></g>`;
    out.push(conGrano(...losa, enPlano("z", 0, tablas)));
    out.push(cara([[0, 0, 0], [L, 0, 0], [L, L, 0], [0, L, 0]], "none", 2.2));
    // luz de la ventana sobre el piso
    out.push(rectZ(0, 2.0, 4.6, 2.1, 4.4, luzG(0.22), 0));
  }

  parte("alfombra_trenzada");
  {
    // alfombra ovalada de trapo trenzado: anillos de colores y la trenza marcada con trazos cortos
    const anillos: [number, string][] = [[2.35, G.bermellon], [2.0, G.naranjaClara], [1.62, G.papel], [1.25, G.bermellon], [0.88, G.naranjaClara], [0.5, G.cremaClara], [0.2, G.bermellon]];
    out.push(circulo(6.1, 6.2, 0, 2.35, G.bermellon, 2.2));
    for (const [r, col] of anillos.slice(1)) out.push(circulo(6.1, 6.2, 0, r, col, 0));
    for (const [r] of anillos) out.push(circulo(6.1, 6.2, 0, r - 0.09, "none", 2.6, `stroke="${sombraG(0.22)}" stroke-dasharray="3 5"`));
  }

  parte("paredes_tablas");
  {
    const A = ISO.A;
    out.push(conGrano(
      // tablas crema: la pared izquierda un poco más tibia que la derecha
      enPlano("u", 0, `<rect x="0" y="0" width="${L * A}" height="${f(H * A)}" fill="url(#granja-tabla)"/><rect x="0" y="0" width="${L * A}" height="${f(H * A)}" fill="${G.naranja}" fill-opacity="0.1"/>`),
      enPlano("v", 0, `<rect x="0" y="0" width="${L * A}" height="${f(H * A)}" fill="url(#granja-tabla)"/>`),
    ));
    out.push(cara([[0, 0, 0], [0, L, 0], [0, L, H], [0, 0, H]], "none"), cara([[0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H]], "none"));
    // zócalo de madera
    out.push(rectU(0.001, 5.5, L, 0, 0.35, madera.d, 1.4), rectV(0.001, MUEBLES.mesonDer.u1, L, 0, 0.35, madera.d, 1.4));
    // canto superior y extremos de las paredes
    const t = GROSOR;
    out.push(cara([[0, L, H], [0, 0, H], [L, 0, H], [L, -t, H], [-t, -t, H], [-t, L, H]], G.papel));
    out.push(cara([[-t, L, -LOSA], [0, L, -LOSA], [0, L, H], [-t, L, H]], G.papel));
    out.push(cara([[L, -t, -LOSA], [L, 0, -LOSA], [L, 0, H], [L, -t, H]], G.crema));
    // azulejos de loza detrás de los mesones
    const zA0 = MUEBLES.mesonIzq.alto, zA1 = 3.0;
    out.push(rectU(0.002, 0, MUEBLES.mesonIzq.v1, zA0, zA1, G.papel, 1.6), rectV(0.002, 0, MUEBLES.mesonDer.u1, zA0, zA1, G.papel, 1.6));
    for (let z = zA0 + 0.27; z < zA1; z += 0.27) {
      out.push(linea([0.002, 0, z], [0.002, MUEBLES.mesonIzq.v1, z], G.naranjaClara, 1.2));
      out.push(linea([0, 0.002, z], [MUEBLES.mesonDer.u1, 0.002, z], G.naranjaClara, 1.2));
    }
    for (let s = 0.4; s < MUEBLES.mesonIzq.v1; s += 0.4) out.push(linea([0.002, s, zA0], [0.002, s, zA1], G.naranjaClara, 1.2));
    for (let s = 0.4; s < MUEBLES.mesonDer.u1; s += 0.4) out.push(linea([s, 0.002, zA0], [s, 0.002, zA1], G.naranjaClara, 1.2));
    out.push(rectU(0.004, 0, MUEBLES.mesonIzq.v1, zA1, zA1 + 0.1, madera.a, 1.2), rectV(0.004, 0, MUEBLES.mesonDer.u1, zA1, zA1 + 0.1, madera.a, 1.2));
  }

  parte("vigas_pilar");
  {
    // viga bajo el techo en las dos paredes y pilar en la esquina del fondo, de madera naranja con vetas
    const z0 = 5.72, z1 = 6.08, p = 0.32;
    const veta = (a: P3, b: P3) => linea(a, b, sombraG(0.28), 1.1);
    out.push(conGrano(
      cajaG(0, p, 0, p, 0, z0, madera, 2, 0.2),
      veta([p, 0.12, 0.6], [p, 0.14, z0 - 0.4]), veta([0.1, p, 0.9], [0.12, p, z0 - 0.7]), veta([0.22, p, 2.6], [0.2, p, 4.8]),
      cajaG(0, 0.28, 0, L, z0, z1, madera, 2, 0.2),
      veta([0.28, 1.2, z0 + 0.12], [0.28, 4.8, z0 + 0.14]), veta([0.28, 5.6, z0 + 0.24], [0.28, 9.4, z0 + 0.2]),
      cajaG(0, L, 0, 0.28, z0, z1, madera, 2, 0.2),
      veta([1.0, 0.28, z0 + 0.13], [4.6, 0.28, z0 + 0.15]), veta([5.4, 0.28, z0 + 0.25], [9.2, 0.28, z0 + 0.22]),
    ));
    // clavos
    for (const [u, v] of [[1.6, 0.28], [5.0, 0.28], [8.6, 0.28]] as const) out.push(circulo(u, v, z0 + 0.18, 0.04, G.chocolate, 0));
    for (const v of [2.5, 6.5]) out.push(circulo(0.28, v, z0 + 0.18, 0.04, G.chocolate, 0));
  }

  parte("campana_de_vaca");
  {
    // campana de vaca colgada del pilar por su collar de cuero cosido
    const { x, y } = proyectar(0.32, 0.32, 4.95);
    const collar = `M${f(x)} ${f(y)} C${f(x - 15)} ${f(y + 6)} ${f(x - 13)} ${f(y + 30)} ${f(x - 4)} ${f(y + 34)} M${f(x)} ${f(y)} C${f(x + 15)} ${f(y + 6)} ${f(x + 13)} ${f(y + 30)} ${f(x + 4)} ${f(y + 34)}`;
    out.push(`<path d="${collar}" fill="none" stroke="${GRANJA.tinta}" stroke-width="6.4" stroke-linecap="round"/>`);
    out.push(`<path d="${collar}" fill="none" stroke="${G.bermellon}" stroke-width="4" stroke-linecap="round"/>`);
    out.push(`<path d="${collar}" fill="none" stroke="${G.papel}" stroke-width="0.9" stroke-dasharray="1.6 2.2"/>`);
    out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="${G.chocolate}"/>`);
    // la campana: boca ancha abajo, badajo asomado
    const yb = y + 33;
    out.push(conGrano(`<path d="M${f(x - 7)} ${f(yb)} L${f(x - 12)} ${f(yb + 22)} L${f(x + 12)} ${f(yb + 22)} L${f(x + 7)} ${f(yb)} Z" fill="${G.naranja}" ${trazo(1.6)}/>`));
    out.push(`<ellipse cx="${f(x)}" cy="${f(yb + 22)}" rx="12" ry="3.6" fill="${G.chocolate}"/>`);
    out.push(`<path d="M${f(x)} ${f(yb + 22)} L${f(x)} ${f(yb + 26)}" stroke="${G.chocolate}" stroke-width="2"/><circle cx="${f(x)}" cy="${f(yb + 27.5)}" r="2.8" fill="${G.chocolate}"/>`);
    out.push(`<path d="M${f(x - 4.5)} ${f(yb + 3)} L${f(x - 7.5)} ${f(yb + 18)}" stroke="${G.naranjaClara}" stroke-width="2.4" stroke-linecap="round"/>`);
    out.push(`<rect x="${f(x - 8)}" y="${f(yb - 3)}" width="16" height="4" rx="1.5" fill="${G.naranja}" ${trazo(1.2)}/>`);
  }

  parte("ventana");
  {
    // ---- ventana (pared izquierda) con cenefa de cuadrillé ----
    const [wv0, wv1, wz0, wz1] = [1.9, 4.1, 3.25, 5.35];
    const [gVid, uVid] = degradado(G.lavanda, G.papel, true);
    defs.push(gVid);
    out.push(rectU(0.003, wv0, wv1, wz0, wz1, madera.a, 2));
    out.push(rectU(0.004, wv0 + 0.13, wv1 - 0.13, wz0 + 0.13, wz1 - 0.13, uVid, 1.6));
    // lomas y árboles afuera
    out.push(cara([[0.005, wv0 + 0.13, wz0 + 0.13], [0.005, wv1 - 0.13, wz0 + 0.13], [0.005, wv1 - 0.13, wz0 + 0.55], [0.005, 3.2, wz0 + 0.75], [0.005, wv0 + 0.13, wz0 + 0.5]], G.matcha, 0));
    for (const [v, z, r] of [[2.4, 3.75, 0.36], [3.55, 3.8, 0.42]] as const) {
      const p = proyectar(0.005, v, z);
      out.push(`<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(r * ISO.A * 0.9)}" ry="${f(r * ISO.Z * 1.1)}" fill="${G.matchaOscuro}" stroke="none" transform="translate(${f(p.x)} ${f(p.y)}) skewY(-26.57) translate(${f(-p.x)} ${f(-p.y)})"/>`);
    }
    out.push(linea([0.006, (wv0 + wv1) / 2, wz0 + 0.13], [0.006, (wv0 + wv1) / 2, wz1 - 0.13], madera.d, 4));
    out.push(linea([0.006, wv0 + 0.13, (wz0 + wz1) / 2], [0.006, wv1 - 0.13, (wz0 + wz1) / 2], madera.d, 4));
    out.push(linea([0.006, 2.25, 5.0], [0.006, 2.65, 4.45], G.papel, 2.4, 'opacity="0.9"'));
    out.push(linea([0.006, 2.45, 5.05], [0.006, 2.75, 4.65], G.papel, 2, 'opacity="0.7"'));
    // cenefa: tela cuadrillé con el borde de abajo ondulado
    {
      const A = ISO.A, n = 7, va = wv0 + 0.05, vb = wv1 - 0.05, zt = wz1 - 0.05, zb = wz1 - 0.45;
      let d = `M${f(va * A)} ${f(zt * A)} L${f(va * A)} ${f(zb * A)}`;
      for (let i = 0; i < n; i++) {
        const s0 = va + ((vb - va) * i) / n, s1 = va + ((vb - va) * (i + 1)) / n;
        d += ` Q${f(((s0 + s1) / 2) * A)} ${f((zb - 0.16) * A)} ${f(s1 * A)} ${f(zb * A)}`;
      }
      d += ` L${f(vb * A)} ${f(zt * A)} Z`;
      out.push(enPlano("u", 0.007, `<path d="${d}" fill="url(#granja-cuadrille)" stroke="${GRANJA.tinta}" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`));
      out.push(rectU(0.008, wv0 - 0.02, wv1 + 0.02, wz1 - 0.08, wz1 + 0.04, madera.d, 1.4));
    }
    // repisa de la ventana con dos maceteros de barro
    out.push(cajaG(0, 0.38, wv0 - 0.15, wv1 + 0.15, wz0 - 0.12, wz0, madera, 1.8));
    for (const v of [2.45, 3.55]) {
      const p = proyectar(0.2, v, wz0);
      out.push(cilindro(p.x, p.y, 8, 11, G.naranja, G.naranjaClara, 1.6));
      out.push(`<path d="M${f(p.x)} ${f(p.y - 11)} q-10 -14 -4 -22 q6 8 4 22 q4 -16 12 -18 q2 10 -12 18z" fill="${G.menta}" ${trazo(1.4)}/>`);
    }
  }

  parte("repisas_der");
  {
    // ---- pared derecha: dos repisas con frascos, loza y jarros ----
    out.push(conGrano(cajaG(1.9, 4.9, 0, 0.6, 3.9, 4.0, madera, 1.8), cajaG(1.9, 4.9, 0, 0.6, 4.95, 5.05, madera, 1.8)));
    // frascos de conservas (repisa baja; en la punta libre va el 手机)
    for (const [u, col, h] of [[2.3, G.naranja, 20], [2.8, G.matcha, 26], [3.3, G.bermellon, 18], [3.8, G.jade, 23]] as const) {
      const p = proyectar(u, 0.3, 4.0);
      out.push(cilindro(p.x, p.y, 7.5, h, luzG(0.85), G.papel, 1.5));
      out.push(cilindro(p.x, p.y - 2, 6, h - 8, col, col, 1.2));
      out.push(cilindro(p.x, p.y - h, 8, 4, G.bermellon, G.bermellon, 1.4));
      out.push(`<path d="M${f(p.x - 8)} ${f(p.y - h - 1)} l3 3 l3 -3 l3 3 l3 -3 l3 3" fill="none" stroke="${G.papel}" stroke-width="1"/>`);
    }
    // platos de loza parados contra la pared (repisa alta)
    for (const u of [2.25, 2.75]) {
      out.push(circuloPared("v", 0.12, u, 5.05 + 0.36, 0.34, G.papel, 1.5));
      out.push(circuloPared("v", 0.121, u, 5.05 + 0.36, 0.24, "none", 1.2, `stroke="${G.jade}"`));
    }
    // jarro de leche y dos tazones (repisa alta)
    {
      const p = proyectar(3.45, 0.3, 5.05);
      out.push(cilindro(p.x, p.y, 9, 22, G.papel, G.cremaClara, 1.5));
      out.push(`<path d="M${f(p.x - 9)} ${f(p.y - 13)} L${f(p.x + 9)} ${f(p.y - 13)}" stroke="${G.jade}" stroke-width="3"/>`);
      out.push(`<path d="M${f(p.x + 9)} ${f(p.y - 18)} q8 0 7 7 q-1 4 -7 3" fill="none" ${trazo(1.5)}/>`);
      for (const u of [4.0, 4.45]) {
        const q = proyectar(u, 0.3, 5.05);
        out.push(cilindro(q.x, q.y, 8, 9, G.jade, G.menta, 1.4));
      }
    }
  }

  parte("ristra_de_ajos");
  {
    // ristra de ajos colgada de la viga (pared derecha, entre el refri y la esquina de adelante)
    const p = proyectar(9.15, 0.08, 5.72);
    out.push(`<path d="M${f(p.x)} ${f(p.y)} L${f(p.x)} ${f(p.y + 76)}" stroke="${G.naranja}" stroke-width="2.2"/>`);
    for (let i = 0; i < 7; i++) {
      // cabezas de ajo: redondas abajo, con la punta arriba y sus gajos marcados
      const lado = i % 2 ? 1 : -1, x = p.x + lado * 7, y = p.y + 17 + i * 9.5;
      out.push(`<path d="M${f(x)} ${f(y - 10)} Q${f(x + 2)} ${f(y - 5)} ${f(x + 8)} ${f(y - 1)} Q${f(x + 10)} ${f(y + 6)} ${f(x)} ${f(y + 7)} Q${f(x - 10)} ${f(y + 6)} ${f(x - 8)} ${f(y - 1)} Q${f(x - 2)} ${f(y - 5)} ${f(x)} ${f(y - 10)} Z" fill="${G.papel}" ${trazo(1.2)}/>`);
      out.push(`<path d="M${f(x - 3)} ${f(y - 3)} Q${f(x - 5)} ${f(y + 2)} ${f(x - 3)} ${f(y + 6)} M${f(x + 3)} ${f(y - 3)} Q${f(x + 5)} ${f(y + 2)} ${f(x + 3)} ${f(y + 6)}" fill="none" stroke="${G.lavanda}" stroke-width="1.1"/>`);
    }
    // nudo y briznas secas arriba
    out.push(`<path d="M${f(p.x - 5)} ${f(p.y + 12)} L${f(p.x - 2)} ${f(p.y + 2)} M${f(p.x + 5)} ${f(p.y + 12)} L${f(p.x + 2)} ${f(p.y + 2)} M${f(p.x)} ${f(p.y + 12)} L${f(p.x)} ${f(p.y + 2)}" stroke="${G.naranjaClara}" stroke-width="2" stroke-linecap="round"/>`);
    out.push(`<circle cx="${f(p.x)}" cy="${f(p.y)}" r="2.4" fill="${G.chocolate}"/>`);
  }

  parte("sombras");
  // ---- sombras en el piso ----
  out.push(rectZ(0, 1.7, 2.05, 1.7, 5.5, sombraG(0.12), 0));
  out.push(rectZ(0, 1.7, MUEBLES.mesonDer.u1, 1.7, 2.0, sombraG(0.12), 0));
  out.push(rectZ(0, 5.9, 8.3, 1.9, 2.25, sombraG(0.12), 0));
  out.push(rectZ(0, 1.6, 1.95, 5.6, 9.8, sombraG(0.09), 0));

  /** Puerta de mueble sobre la cara u = cte o v = cte: marco, panel hundido y tirador de bronce. */
  const puerta = (plano: "u" | "v", pos: number, a: number, b: number, z0: number, z1: number) => {
    const r = plano === "u" ? rectU : rectV;
    return [
      r(pos + 0.001, a, b, z0, z1, "none", 1.4),
      r(pos + 0.002, a + 0.12, b - 0.12, z0 + 0.13, z1 - 0.13, sombraG(0.1), 1.1, `stroke="${sombraG(0.45)}"`),
      r(pos + 0.002, a + 0.12, b - 0.12, z1 - 0.2, z1 - 0.13, luzG(0.22), 0),
    ].join("");
  };
  const tirador = (plano: "u" | "v", pos: number, s: number, z: number) => {
    const h = plano === "u" ? proyectar(pos + 0.01, s, z) : proyectar(s, pos + 0.01, z);
    const giro = plano === "u" ? -26.57 : 26.57;
    return `<rect x="${f(h.x - 6)}" y="${f(h.y - 1.5)}" width="12" height="3" rx="1.5" fill="${G.naranjaClara}" ${trazo(1)} transform="rotate(${giro} ${f(h.x)} ${f(h.y)})"/>`;
  };
  const perilla = (plano: "u" | "v", pos: number, s: number, z: number) => {
    const k = plano === "u" ? proyectar(pos + 0.01, s, z) : proyectar(s, pos + 0.01, z);
    return `<circle cx="${f(k.x)}" cy="${f(k.y)}" r="2.6" fill="${G.naranjaClara}" ${trazo(1)}/>`;
  };

  parte("meson_izq");
  // ---- mesón izquierdo (lavaplatos): frentes bermellón, cortina de cuadrillé bajo la loza, cubierta crema ----
  {
    const m = MUEBLES.mesonIzq;
    out.push(caja(0, 1.45, m.v0, m.v1 - 0.05, 0, 0.18, { a: G.chocolate, i: G.chocolate, d: G.chocolate }, 1.6));
    out.push(conGrano(cajaG(0, 1.6, m.v0, m.v1 - 0.05, 0.18, 2.0, mueble)));
    // cortina bajo el lavaplatos, con sus pliegues
    {
      const a = 1.8, b = 3.95, z0 = 0.26, z1 = 1.92;
      out.push(rectPlano("u", 1.603, a, b, z0, z1, "url(#granja-cuadrille)"));
      for (let s = a + 0.36; s < b - 0.1; s += 0.36) out.push(linea([1.604, s, z0 + 0.04], [1.604, s, z1 - 0.2], sombraG(0.18), 2));
      out.push(rectU(1.603, a, b, z0, z1, "none", 1.4));
      out.push(rectU(1.605, a - 0.04, b + 0.04, z1 - 0.12, z1, madera.d, 1.2));
    }
    for (const [a, b] of [[4.05, 5.4]] as [number, number][]) {
      out.push(puerta("u", 1.6, a, b, 0.32, 1.55));
      out.push(rectU(1.601, a, b, 1.62, 1.92, "none", 1.4));
      out.push(tirador("u", 1.6, (a + b) / 2, 1.77), perilla("u", 1.6, a + 0.2, 1.0));
    }
    out.push(cajaG(0, 1.78, m.v0, m.v1 + 0.05, 2.0, 2.2, cubierta, 2, 0.08));
    // lavaplatos de loza
    const lv = MUEBLES.lavaplatos;
    out.push(rectZ(2.2, lv.u0, lv.u1, lv.v0, lv.v1, G.papel, 1.8));
    out.push(cara([[lv.u0 + 0.08, lv.v0 + 0.08, 2.2], [lv.u1 - 0.08, lv.v0 + 0.08, 2.2], [lv.u1 - 0.08, lv.v1 - 0.08, 2.2], [lv.u0 + 0.08, lv.v1 - 0.08, 2.2]], G.cremaClara, 1.2));
    out.push(cara([[lv.u0 + 0.08, lv.v0 + 0.08, 2.2], [lv.u1 - 0.08, lv.v0 + 0.08, 2.2], [lv.u1 - 0.08, lv.v0 + 0.08, 2.0], [lv.u0 + 0.08, lv.v0 + 0.08, 2.0]], G.crema, 0));
    out.push(circulo((lv.u0 + lv.u1) / 2, (lv.v0 + lv.v1) / 2, 2.2, 0.08, G.lavandaOscura, 1.2));
    // llave de bronce (cuello de ganso): mismo trazo que antes, el chorro sale de ANCLAS.llave
    const b = proyectar(0.2, 3.0, 2.2), a1 = proyectar(0.2, 3.0, 3.35), a2 = proyectar(0.75, 3.0, 3.35), e = proyectar(0.75, 3.0, 3.05);
    const d = `M${f(b.x)} ${f(b.y)} L${f(a1.x)} ${f(a1.y)} Q${f((a1.x + a2.x) / 2)} ${f(a1.y - 14)} ${f(a2.x)} ${f(a2.y)} L${f(e.x)} ${f(e.y)}`;
    out.push(`<path d="${d}" fill="none" stroke="${GRANJA.tinta}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
    out.push(`<path d="${d}" fill="none" stroke="${G.naranja}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
    out.push(`<path d="M${f(a1.x - 1)} ${f(a1.y + 30)} L${f(a1.x - 1)} ${f(a1.y + 4)}" stroke="${G.naranjaClara}" stroke-width="1.4" stroke-linecap="round"/>`);
    out.push(cilindro(b.x, b.y, 6, 4, G.naranja, G.naranjaClara, 1.4));
    const mango = proyectar(0.2, 3.35, 2.2);
    out.push(cilindro(mango.x, mango.y, 3.5, 9, G.naranja, G.naranjaClara, 1.2));
    // tabla de picar bajo la manzana
    out.push(conGrano(cajaG(0.35, 1.45, 4.1, 5.3, 2.2, 2.26, madera, 1.6)));
    out.push(circulo(0.6, 5.12, 2.26, 0.06, madera.d, 1));
    {
      // jarro de cucharas de palo, en el mesón del lavaplatos, junto a la pared (lejos de la tetera)
      const p = proyectar(0.4, 1.5, 2.2);
      for (const [dx, h, col] of [[-3, 28, madera.a], [2, 32, madera.d], [5, 25, G.naranjaClara]] as const)
        out.push(`<path d="M${f(p.x + dx)} ${f(p.y - 8)} L${f(p.x + dx * 1.6)} ${f(p.y - h)}" stroke="${GRANJA.tinta}" stroke-width="4.4" stroke-linecap="round"/><path d="M${f(p.x + dx)} ${f(p.y - 8)} L${f(p.x + dx * 1.6)} ${f(p.y - h)}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`);
      out.push(cilindro(p.x, p.y, 8, 15, G.cremaClara, G.papel, 1.6));
      out.push(`<path d="M${f(p.x - 8)} ${f(p.y - 9)} Q${f(p.x)} ${f(p.y - 5)} ${f(p.x + 8)} ${f(p.y - 9)}" fill="none" stroke="${G.jade}" stroke-width="2.4"/>`);
    }
  }

  parte("meson_der");
  // ---- mesón derecho (cocina) ----
  {
    const m = MUEBLES.mesonDer;
    out.push(caja(m.u0, m.u1 - 0.05, 0, 1.45, 0, 0.18, { a: G.chocolate, i: G.chocolate, d: G.chocolate }, 1.6));
    out.push(conGrano(cajaG(m.u0, m.u1 - 0.05, 0, 1.6, 0.18, 2.0, mueble)));
    // horno de fierro con vidrio tibio
    out.push(rectV(1.601, 2.4, 4.05, 0.3, 1.58, G.chocolate, 1.8));
    const [gH, uH] = degradado(G.chocolate, G.bermellon, true);
    defs.push(gH);
    out.push(rectV(1.602, 2.6, 3.85, 0.5, 1.25, uH, 1.4));
    out.push(linea([2.75, 1.603, 1.15], [3.0, 1.603, 0.7], G.papel, 1.6, 'opacity="0.35"'));
    out.push(linea([2.6, 1.61, 1.42], [3.85, 1.61, 1.42], G.naranjaClara, 3));
    out.push(rectV(1.601, 2.4, 4.05, 1.62, 1.95, "none", 1.4));
    for (const u of [2.7, 3.05, 3.4, 3.75]) {
      const p = proyectar(u, 1.61, 1.78);
      out.push(`<circle cx="${f(p.x)}" cy="${f(p.y)}" r="3.4" fill="${G.papel}" ${trazo(1.2)}/>`);
    }
    // otras puertas
    for (const [a, b] of [[1.75, 2.35], [4.1, 5.6]] as [number, number][]) {
      out.push(puerta("v", 1.6, a, b, 0.32, 1.55));
      out.push(rectV(1.601, a, b, 1.62, 1.92, "none", 1.4));
      out.push(tirador("v", 1.6, (a + b) / 2, 1.77));
    }
    out.push(cajaG(m.u0, m.u1 + 0.05, 0, 1.78, 2.0, 2.2, cubierta, 2, 0.08));
    // placa
    const pl = MUEBLES.placa;
    out.push(rectZ(2.2, pl.u0, pl.u1, pl.v0, pl.v1, G.chocolate, 1.8));
    for (const u of [2.8, 3.6]) {
      out.push(circulo(u, 0.85, 2.2, 0.36, "none", 1.6, `stroke="${G.lavandaOscura}"`));
      out.push(circulo(u, 0.85, 2.2, 0.2, "none", 1.2, `stroke="${G.lavandaOscura}"`));
    }
  }

  parte("mesa_mantel");
  // ---- mesa de comer con mantel cuadrillé ----
  // contra la pared izquierda: se dibuja como si estuviera en la derecha y se espeja
  out.push(enEspejo(() => {
    const out: string[] = [];
    const k = MUEBLES.mesa, m = { u0: k.v0, u1: k.v1, v0: k.u0, v1: k.u1, alto: k.alto };
    const pata = (u: number, v: number) => cajaG(u, u + 0.16, v, v + 0.16, 0, m.alto - 0.15, madera, 1.5);
    out.push(conGrano(pata(m.u0 + 0.1, m.v0 + 0.05), pata(m.u1 - 0.26, m.v0 + 0.05), pata(m.u0 + 0.1, m.v1 - 0.21), pata(m.u1 - 0.26, m.v1 - 0.21)));
    out.push(conGrano(cajaG(m.u0, m.u1, m.v0, m.v1, m.alto - 0.15, m.alto, madera)));
    // mantel: encima y una caída por los dos lados que se ven
    const e = 0.05, u0 = m.u0 - e, u1 = m.u1 + e, v0 = m.v0 - e, v1 = m.v1 + e, z = m.alto + 0.002, zc = m.alto - 0.34;
    out.push(rectPlano("v", v1, u0, u1, zc, z, "url(#granja-cuadrille)"), rectPlano("u", u1, v0, v1, zc, z, "url(#granja-cuadrille)"));
    out.push(cara([[u0, v1, zc], [u1, v1, zc], [u1, v1, z], [u0, v1, z]], sombraG(0.1), 0));
    out.push(rectPlano("z", z, u0, u1, v0, v1, "url(#granja-cuadrille)"));
    out.push(caja(u0, u1, v0, v1, zc, z, { a: "none", i: "none", d: "none" }, 1.8));
    out.push(linea([u0, v1, zc + 0.07], [u1, v1, zc + 0.07], G.bermellon, 1.4), linea([u1, v0, zc + 0.07], [u1, v1, zc + 0.07], G.bermellon, 1.4));
    return out;
  }));

  parte("pisos_cuero");
  // ---- pisos (taburetes) con asiento de cuero cosido ----
  for (const v of [6.8, 8.7]) {
    const u = 2.0, zs = 1.25;
    const patas: string[] = [];
    for (const [du, dv] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) patas.push(linea([u + du, v + dv, 0], [u + du * 0.7, v + dv * 0.7, zs], GRANJA.tinta, 4.4), linea([u + du, v + dv, 0], [u + du * 0.7, v + dv * 0.7, zs], madera.d, 2.4));
    patas.push(linea([u - 0.2, v + 0.2, 0.5], [u + 0.2, v + 0.2, 0.5], madera.d, 2));
    out.push(...patas);
    const p = proyectar(u, v, zs);
    out.push(conGrano(
      cilindro(p.x, p.y + 5, 21, 5, madera.d, madera.a, 1.6),
      `<ellipse cx="${f(p.x)}" cy="${f(p.y - 2)}" rx="18" ry="9" fill="${GRANJA.cuero.a}" ${trazo(1.4)}/>`,
    ));
    out.push(`<ellipse cx="${f(p.x)}" cy="${f(p.y - 2.4)}" rx="13.5" ry="6.4" fill="none" stroke="${G.papel}" stroke-width="1.1" stroke-dasharray="2 2.2"/>`);
    out.push(`<path d="M${f(p.x - 10)} ${f(p.y - 6)} Q${f(p.x - 4)} ${f(p.y - 8.6)} ${f(p.x + 3)} ${f(p.y - 8.2)}" fill="none" stroke="${luzG(0.5)}" stroke-width="2" stroke-linecap="round"/>`);
  }

  let desdeFrente = 0;
  parte("rincon_paja");
  // ---- rincón de granja: ajíes a la izquierda; a la derecha, junto al refri, fardo de paja con el canasto de huevos y saco de arroz 米 ----
  {
    // ristra de ajíes colgada de la viga
    const r = proyectar(0.05, 9.2, 5.72);
    out.push(`<path d="M${f(r.x)} ${f(r.y)} L${f(r.x)} ${f(r.y + 70)}" stroke="${G.naranja}" stroke-width="2.2"/>`);
    for (let i = 0; i < 7; i++) {
      const lado = i % 2 ? 1 : -1, x = r.x + lado * 4, y = r.y + 12 + i * 9;
      out.push(`<path d="M${f(x)} ${f(y)} Q${f(x + lado * 9)} ${f(y + 4)} ${f(x + lado * 6)} ${f(y + 18)} Q${f(x + lado * 2)} ${f(y + 9)} ${f(x)} ${f(y)} Z" fill="${G.bermellon}" ${trazo(1.1)}/>`);
      out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="${G.jade}"/>`);
    }
    out.push(`<circle cx="${f(r.x)}" cy="${f(r.y)}" r="2.4" fill="${G.chocolate}"/>`);
    // lo que sigue va en su propia capa (cuarto_cocina_frente): está delante del refri, que es un objeto aparte
    desdeFrente = out.length;
    // fardo de paja: silueta blanda (esquinas redondeadas), cuerpo naranja clara con briznas a lo largo,
    // la punta (u1) con la paja cortada, pelos que se salen por los cantos y dos amarras bermellón
    const [u0, u1, v0, v1, z1] = [8.4, 9.9, 0.1, 1.22, 1.0];
    out.push(rectZ(0, u0, u1 + 0.25, v0, v1 + 0.12, sombraG(0.14), 0));
    // un azar fijo (siempre el mismo dibujo)
    const azar = (i: number) => { const t = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return t - Math.floor(t); };
    type Q2 = { x: number; y: number };
    /** Polígono con las esquinas redondeadas (radio r en píxeles). */
    const blando = (pts: Q2[], r: number) => {
      const n = pts.length;
      const hacia = (a: Q2, b: Q2) => { const d = Math.hypot(b.x - a.x, b.y - a.y), k = Math.min(r, d / 2.2) / d; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
      let d = "";
      for (let i = 0; i < n; i++) {
        const p = pts[i], a = hacia(p, pts[(i + n - 1) % n]), b = hacia(p, pts[(i + 1) % n]);
        d += `${i ? "L" : "M"}${f(a.x)} ${f(a.y)} Q${f(p.x)} ${f(p.y)} ${f(b.x)} ${f(b.y)} `;
      }
      return d + "Z";
    };
    const silueta = ([[u0, v0, z1], [u1, v0, z1], [u1, v0, 0], [u1, v1, 0], [u0, v1, 0], [u0, v1, z1]] as P3[]).map(xy);
    const punta = ([[u1, v0, z1], [u1, v0, 0], [u1, v1, 0], [u1, v1, z1]] as P3[]).map(xy);
    const lomo = blando(silueta, 11);
    // briznas largas a lo largo del fardo (eje u) en la cara de arriba y la de adelante
    const largas: string[] = [];
    const du = { x: xy([1, 0, 0]).x - xy([0, 0, 0]).x, y: xy([1, 0, 0]).y - xy([0, 0, 0]).y };
    for (let i = 0; i < 34; i++) {
      const a = azar(i + 500), b = azar(i + 600), arriba = i % 2 === 0;
      const q: P3 = arriba ? [u0 + 0.05 + a * (u1 - u0 - 0.5), v0 + 0.1 + b * (v1 - v0 - 0.2), z1] : [u0 + 0.05 + a * (u1 - u0 - 0.5), v1, 0.1 + b * (z1 - 0.2)];
      const p = xy(q), largo = 0.22 + azar(i + 700) * 0.22, cur = (azar(i + 800) - 0.5) * 3;
      const e = { x: p.x + du.x * largo, y: p.y + du.y * largo };
      largas.push(`<path d="M${f(p.x)} ${f(p.y)} Q${f((p.x + e.x) / 2)} ${f((p.y + e.y) / 2 + cur)} ${f(e.x)} ${f(e.y)}" stroke="${i % 3 ? G.naranja : G.cremaClara}" stroke-width="${i % 3 ? 1.4 : 1.6}" stroke-linecap="round" fill="none"/>`);
    }
    // canto de arriba con la cara de adelante: un pliegue suave, no una arista de caja
    const k = xy([u1, v1, z1]), kIzq = xy([u0, v1, z1]), kAb = xy([u1, v1, 0]);
    largas.push(`<path d="M${f(kIzq.x + 6)} ${f(kIzq.y + 2)} L${f(k.x - 7)} ${f(k.y - 2)}" stroke="${G.naranja}" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`);
    out.push(conGrano(
      `<path d="${lomo}" fill="${G.naranjaClara}"/>`,
      ...largas,
      // la punta, con la paja cortada (patrón de briznas) y un poco de sombra
      `<path d="${blando(punta, 9)}" fill="url(#granja-paja)"/>`,
      `<path d="${blando(punta, 9)}" fill="${sombraG(0.1)}"/>`,
      `<path d="M${f(k.x)} ${f(k.y + 6)} L${f(kAb.x)} ${f(kAb.y - 6)}" stroke="${G.naranja}" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`,
      `<path d="${lomo}" fill="none" ${trazo(2)}/>`,
    ));
    // pelos de paja que se salen: por la punta, por el canto de arriba y por la esquina de adelante
    const pelos = (pts: P3[], dir: [number, number], n0: number) =>
      pts.map((q, i) => {
        const p = xy(q), kk = azar(n0 + i), largo = 6 + kk * 8, ang = (azar(n0 + i + 50) - 0.5) * 1.2;
        const dx = (dir[0] * Math.cos(ang) - dir[1] * Math.sin(ang)) * largo, dy = (dir[0] * Math.sin(ang) + dir[1] * Math.cos(ang)) * largo;
        const col = i % 3 === 1 ? G.naranjaClara : G.naranja;
        return `<path d="M${f(p.x)} ${f(p.y)} q${f(dx * 0.5)} ${f(dy * 0.5 - 1.5)} ${f(dx)} ${f(dy)}" stroke="${col}" stroke-width="${i % 3 === 1 ? 2.2 : 1.6}" stroke-linecap="round" fill="none"/>`;
      }).join("");
    const paso = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
    out.push(pelos(paso(v0 + 0.08, v1 - 0.08, 9).map((v) => [u1 - 0.02, v, z1 - 0.03] as P3), [0.55, -0.85], 0));
    out.push(pelos(paso(0.12, z1 - 0.12, 7).map((z) => [u1 - 0.02, v0 + 0.04, z] as P3), [0.95, -0.3], 20));
    out.push(pelos(paso(0.12, z1 - 0.12, 7).map((z) => [u1 - 0.02, v1 - 0.02, z] as P3), [0.9, 0.45], 30));
    out.push(pelos(paso(u0 + 0.25, u1 - 0.2, 10).map((u) => [u, v0 + 0.06, z1] as P3), [0.15, -1], 40));
    out.push(pelos(paso(u0 + 0.25, u1 - 0.2, 7).map((u) => [u, v1 - 0.02, 0.03] as P3), [-0.3, 1], 60));
    // dos amarras de cuerda bermellón que abrazan el fardo (doblan suave por el canto)
    for (const u of [u0 + 0.46, u0 + 1.0]) {
      const a = xy([u, v0 + 0.05, z1]), c = xy([u, v1, z1]), b = xy([u, v1, 0.03]);
      const k1 = { x: c.x + (a.x - c.x) * 0.15, y: c.y + (a.y - c.y) * 0.15 }, k2 = { x: c.x + (b.x - c.x) * 0.15, y: c.y + (b.y - c.y) * 0.15 };
      const d = `M${f(a.x)} ${f(a.y)} L${f(k1.x)} ${f(k1.y)} Q${f(c.x)} ${f(c.y)} ${f(k2.x)} ${f(k2.y)} L${f(b.x)} ${f(b.y)}`;
      out.push(`<path d="${d}" fill="none" stroke="${GRANJA.tinta}" stroke-width="4.6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${G.bermellon}" stroke-width="2.6" stroke-linecap="round"/>`);
    }
    // canasto trenzado con huevos, sobre el fardo
    {
      const p = proyectar(9.1, 0.62, 1.0);
      // asa del canasto
      out.push(`<path d="M${f(p.x - 15)} ${f(p.y - 17)} Q${f(p.x)} ${f(p.y - 44)} ${f(p.x + 15)} ${f(p.y - 17)}" fill="none" stroke="${GRANJA.tinta}" stroke-width="5.4" stroke-linecap="round"/>`);
      out.push(`<path d="M${f(p.x - 15)} ${f(p.y - 17)} Q${f(p.x)} ${f(p.y - 44)} ${f(p.x + 15)} ${f(p.y - 17)}" fill="none" stroke="${G.naranja}" stroke-width="3" stroke-linecap="round"/>`);
      // huevos asomados
      for (const [dx, dy] of [[-7, -20], [4, -22], [-1, -18]] as const)
        out.push(`<ellipse cx="${f(p.x + dx)}" cy="${f(p.y + dy)}" rx="5" ry="6.4" fill="${G.papel}" ${trazo(1.2)}/>`);
      out.push(conGrano(
        `<path d="M${f(p.x - 18)} ${f(p.y - 17)} L${f(p.x - 15)} ${f(p.y)} A15 7 0 0 0 ${f(p.x + 15)} ${f(p.y)} L${f(p.x + 18)} ${f(p.y - 17)} A18 7 0 0 1 ${f(p.x - 18)} ${f(p.y - 17)} Z" fill="url(#granja-trenza)" ${trazo(1.6)}/>`,
        `<path d="M${f(p.x - 18)} ${f(p.y - 17)} A18 7 0 0 0 ${f(p.x + 18)} ${f(p.y - 17)}" fill="none" stroke="${G.naranja}" stroke-width="4"/>`,
        `<path d="M${f(p.x - 18)} ${f(p.y - 17)} A18 7 0 0 0 ${f(p.x + 18)} ${f(p.y - 17)}" fill="none" ${trazo(1.4)}/>`,
      ));
    }
    // saco de arroz parado junto al fardo
    const s = proyectar(9.0, 2.2, 0);
    const [x, y] = [s.x, s.y];
    out.push(`<ellipse cx="${f(x + 2)}" cy="${f(y)}" rx="24" ry="8" fill="${sombraG(0.14)}"/>`);
    out.push(conGrano(`<path d="M${f(x - 21)} ${f(y - 4)} Q${f(x - 26)} ${f(y - 26)} ${f(x - 15)} ${f(y - 40)} L${f(x - 8)} ${f(y - 44)} L${f(x + 8)} ${f(y - 44)} L${f(x + 15)} ${f(y - 40)} Q${f(x + 26)} ${f(y - 26)} ${f(x + 21)} ${f(y - 4)} Q${f(x)} ${f(y + 6)} ${f(x - 21)} ${f(y - 4)} Z" fill="${G.crema}" ${trazo(1.8)}/>`));
    // boca del saco, amarrada, con la tela recogida arriba
    out.push(`<path d="M${f(x - 9)} ${f(y - 44)} Q${f(x - 12)} ${f(y - 54)} ${f(x - 4)} ${f(y - 52)} Q${f(x)} ${f(y - 57)} ${f(x + 4)} ${f(y - 52)} Q${f(x + 12)} ${f(y - 54)} ${f(x + 9)} ${f(y - 44)} Z" fill="${G.cremaClara}" ${trazo(1.4)}/>`);
    out.push(`<path d="M${f(x - 10)} ${f(y - 44)} Q${f(x)} ${f(y - 41)} ${f(x + 10)} ${f(y - 44)}" fill="none" stroke="${GRANJA.tinta}" stroke-width="4.4" stroke-linecap="round"/><path d="M${f(x - 10)} ${f(y - 44)} Q${f(x)} ${f(y - 41)} ${f(x + 10)} ${f(y - 44)}" fill="none" stroke="${G.bermellon}" stroke-width="2.4" stroke-linecap="round"/>`);
    out.push(`<path d="M${f(x - 16)} ${f(y - 12)} Q${f(x)} ${f(y - 9)} ${f(x + 16)} ${f(y - 12)} M${f(x - 18)} ${f(y - 30)} Q${f(x)} ${f(y - 27)} ${f(x + 18)} ${f(y - 30)}" fill="none" stroke="${G.naranja}" stroke-width="1.1" opacity="0.6"/>`);
    // 米 dibujado con trazos (no depende de la fuente del celular): horizontal, vertical, dos puntos arriba y dos diagonales abajo
    out.push(`<g aria-label="米" fill="none" stroke="${G.bermellon}" stroke-width="2.6" stroke-linecap="round"><path d="M${f(x - 8.5)} ${f(y - 21)} L${f(x + 8.5)} ${f(y - 21)} M${f(x)} ${f(y - 30)} L${f(x)} ${f(y - 10)} M${f(x - 6.5)} ${f(y - 28)} L${f(x - 4)} ${f(y - 24.5)} M${f(x + 6.5)} ${f(y - 28)} L${f(x + 4)} ${f(y - 24.5)} M${f(x - 1)} ${f(y - 20)} L${f(x - 8)} ${f(y - 13)} M${f(x + 1)} ${f(y - 20)} L${f(x + 8)} ${f(y - 13)}"/></g>`);
    // granos que se escaparon
    for (const [dx, dy] of [[26, -1], [31, 3], [22, 5]] as const) out.push(`<ellipse cx="${f(x + dx)}" cy="${f(y + dy)}" rx="2" ry="1.2" fill="${G.papel}" ${trazo(0.8)}/>`);
  }

  const frente = entintar(out.splice(desdeFrente).join(""));
  archivo("cuarto_cocina_frente", [0, 0, 1000, 1000], 2000, defsGranja(), frente);
  const cuerpo = entintar(out.join(""));
  archivo("cuarto_cocina", [0, 0, 1000, 1000], 2000, defs, cuerpo);
  escribirPartes("cuarto_cocina", partes, out.map(entintar), defs);
  return { defs, cuerpo, frente };
}

// =====================================================================================
// EL LIVING COMEDOR (客厅): cuarto y mesa vista desde arriba, en public/arte/living/
// =====================================================================================
/** Telas y fichas del living (paleta mantel): el sofá lavanda con cojines crema; fichas de colores de la paleta. */
const TELA = C.lavanda;
const TELA_CLARA = { a: "#FFF6EA", i: "#FCEBD6", d: "#F0D2AE" };
const FICHAS: Colores[] = [
  { a: "#F2C08A", i: "#E59D45", d: "#C47E2C" },
  C.salvia,
  C.lavanda,
  C.menta,
  { a: "#FFF6EA", i: "#F7D7B3", d: "#DDB68C" },
];


/**
 * Silla de comedor centrada en (u, v), con el respaldo del lado contrario a la mesa (`respaldo`).
 * Las que tienen el respaldo atrás (u- o v-) se dibujan antes que la mesa; las de adelante, después.
 */
/**
 * Silla del comedor (medidas en `SILLA`): patas, asiento de madera con un cojín de salvia abullonado y un
 * respaldo de travesaño curvo con tres barrotes. `respaldo` es el lado donde va (lejos de la mesa).
 */
function sillaComedor(u: number, v: number, respaldo: "u-" | "u+" | "v-" | "v+"): string[] {
  const out: string[] = [];
  const { s, zA, zB, zR, pata: p } = SILLA;
  const [u0, u1, v0, v1] = [u - s, u + s, v - s, v + s];
  const pata = (pu: number, pv: number, z1: number) => caja(pu, pu + p, pv, pv + p, 0, z1, C.madera, 1.4);
  // patas de atrás primero (las de menor u + v)
  const esquinas: [number, number][] = [[u0, v0], [u1 - p, v0], [u0, v1 - p], [u1 - p, v1 - p]];
  const enRespaldo = (pu: number, pv: number) =>
    respaldo === "u-" ? pu === u0 : respaldo === "u+" ? pu === u1 - p : respaldo === "v-" ? pv === v0 : pv === v1 - p;
  const enU = respaldo === "u-" || respaldo === "u+";
  // el plano del respaldo: fijo en u (u- / u+) o en v (v- / v+), y lo largo va por el otro eje
  const fijo = respaldo === "u-" ? u0 : respaldo === "u+" ? u1 - p : respaldo === "v-" ? v0 : v1 - p;
  const [l0, l1] = enU ? [v0, v1] : [u0, u1];
  const tramo = (a0: number, a1: number, z0: number, z1: number, colores = C.madera, g = 1.3) =>
    enU ? caja(fijo, fijo + p, a0, a1, z0, z1, colores, g) : caja(a0, a1, fijo, fijo + p, z0, z1, colores, g);
  const respaldoCaja = () => {
    const piezas: string[] = [];
    const zT = zR - 0.34; // travesaño de arriba
    // tres barrotes entre el asiento y el travesaño
    for (const k of [0.3, 0.5, 0.7]) {
      const c = l0 + (l1 - l0) * k;
      piezas.push(tramo(c - 0.05, c + 0.05, zB + 0.05, zT, C.madera, 1.1));
    }
    // travesaño curvo: un poco más alto al centro (tres tramos)
    const a = l0 + (l1 - l0) * 0.33, b = l0 + (l1 - l0) * 0.67;
    piezas.push(tramo(l0, a, zT, zR - 0.06), tramo(b, l1, zT, zR - 0.06), tramo(a - 0.01, b + 0.01, zT, zR));
    return piezas;
  };
  const atras = respaldo === "u-" || respaldo === "v-";
  const patas = (delRespaldo: boolean) => {
    for (const [pu, pv] of esquinas) if (enRespaldo(pu, pv) === delRespaldo) out.push(pata(pu, pv, delRespaldo ? zR : zA));
  };
  const asiento = () => {
    out.push(caja(u0, u1, v0, v1, zA - 0.1, zA, C.madera, 1.6));
    // cojín: un poco más chico que el asiento y con los bordes redondeados por el trazo grueso
    out.push(caja(u0 + 0.05, u1 - 0.05, v0 + 0.05, v1 - 0.05, zA, zB, C.salvia, 1.5));
    const c = proyectar(u, v, zB);
    out.push(`<ellipse cx="${f(c.x)}" cy="${f(c.y)}" rx="9" ry="4.5" fill="#ffffff" opacity="0.35"/>`);
  };
  // respaldo atrás: respaldo, patas y asiento; respaldo adelante: patas, asiento y al final el respaldo
  if (atras) { patas(true); out.push(...respaldoCaja()); patas(false); asiento(); }
  else { patas(false); asiento(); patas(true); out.push(...respaldoCaja()); }
  return out;
}


function living() {
  const defs: string[] = [];
  const out: string[] = [];
  /** Partes del cuarto para las capas de Krita (arte-krita/cuarto_living.ora). */
  const partes: [string, number][] = [];
  const parte = (nombre: string) => partes.push([nombre, out.length]);
  /** Muebles con capa propia (`PIEZAS_LIVING`): desde dónde hasta dónde de `out` va cada uno. */
  const piezas = new Map<string, [number, number]>();
  const pieza = (id: string, dibujar: () => void) => {
    const desde = out.length;
    dibujar();
    piezas.set(id, [desde, out.length]);
  };
  const { mesa, sofa, muebleTele: mt, alfombra: al, tele: tv, foto } = MUEBLES_LIVING;

  parte("piso");
  out.push(...pisoDeTablas(defs));

  parte("paredes");
  out.push(...paredesLisas());
  // friso de salvia en la parte baja, con su moldura de madera y el zócalo
  const zF = 1.75;
  out.push(rectU(0.001, 0, L, 0, zF, C.salvia.a, 1.4));
  out.push(rectV(0.001, 0, L, 0, zF, C.salvia.a, 1.4));
  for (let s = 0.5; s < L; s += 0.5) {
    out.push(linea([0.001, s, 0.35], [0.001, s, zF], C.salvia.linea, 1.2));
    out.push(linea([s, 0.001, 0.35], [s, 0.001, zF], C.salvia.linea, 1.2));
  }
  out.push(rectU(0.002, 0, L, zF, zF + 0.14, C.madera.i, 1.4));
  out.push(rectV(0.002, 0, L, zF, zF + 0.14, C.madera.a, 1.4));
  out.push(rectU(0.002, 0, L, 0, 0.35, C.zocalo, 1.4));
  out.push(rectV(0.002, 0, L, 0, 0.35, C.zocalo, 1.4));
  // ventana redonda (pared izquierda)
  {
    const vc = 7.0, zc = 3.75;
    const [gVid, uVid] = degradado("#E4DDF3", "#D3C8EA", true);
    defs.push(gVid);
    out.push(circuloPared("u", 0.003, vc, zc, 1.25, C.madera.i, 2));
    out.push(circuloPared("u", 0.004, vc, zc, 1.06, uVid, 1.6));
    for (const [v, z, r] of [[6.55, 3.25, 0.38], [7.15, 3.15, 0.42], [7.65, 3.3, 0.26]] as const) out.push(circuloPared("u", 0.005, v, z, r, "#CFCE8C", 0));
    out.push(circuloPared("u", 0.004, vc, zc, 1.06, "none", 1.6)); // el borde del vidrio queda encima de los árboles
    out.push(linea([0.005, vc, zc - 1.06], [0.005, vc, zc + 1.06], C.madera.d, 4));
    out.push(linea([0.005, vc - 1.06, zc], [0.005, vc + 1.06, zc], C.madera.d, 4));
    out.push(linea([0.005, 6.4, 4.4], [0.005, 6.75, 3.95], "#ffffff", 2.4, 'opacity="0.9"'));
    out.push(linea([0.005, 6.6, 4.5], [0.005, 6.9, 4.15], "#ffffff", 2, 'opacity="0.7"'));
  }
  // cuadro de bambú (pared derecha); los tallos y las hojas van relativos a su borde izquierdo
  {
    const { u0, u1, z0, z1 } = MUEBLES_LIVING.bambu;
    const du = u0 - 2.5;
    out.push(rectV(0.004, u0, u1, z0, z1, C.madera.i, 2));
    out.push(rectV(0.005, u0 + 0.14, u1 - 0.14, z0 + 0.14, z1 - 0.14, C.crema, 1.4));
    for (const [base, za, zb] of [[2.95, 3.25, 4.45], [3.35, 3.25, 4.2], [3.95, 3.25, 4.35]] as const) {
      const u = base + du;
      out.push(linea([u, 0.006, za], [u, 0.006, zb], C.hojaOsc, 4));
      for (let z = za + 0.3; z < zb; z += 0.3) out.push(linea([u - 0.06, 0.006, z], [u + 0.06, 0.006, z], T, 1.6));
    }
    for (const [u, z, dx, dz] of [[2.95, 4.1, 0.35, 0.18], [2.95, 3.8, -0.3, 0.12], [3.35, 3.95, 0.32, 0.05], [3.95, 4.05, -0.34, 0.15], [3.95, 3.7, 0.3, 0.1], [3.95, 4.3, 0.28, 0.16]] as const)
      out.push(linea([u + du, 0.006, z], [u + du + dx, 0.006, z + dz], C.hoja, 4.5));
    out.push(rectV(0.006, 4.12 + du, 4.26 + du, 3.28, 3.45, C.rojo, 0));
  }
  // foto de la familia (pared derecha): marco de madera, paspartú crema y cinco vaquitas (papá, mamá, el hermano, la vaquita y la hermana)
  {
    const { u0, u1, z0, z1 } = foto;
    out.push(rectV(0.004, u0, u1, z0, z1, C.madera.d, 2));
    out.push(rectV(0.005, u0 + 0.1, u1 - 0.1, z0 + 0.1, z1 - 0.1, C.crema, 1.4));
    out.push(rectV(0.006, u0 + 0.2, u1 - 0.2, z0 + 0.2, z1 - 0.2, "#CFE9F5", 1.2));
    out.push(rectV(0.007, u0 + 0.2, u1 - 0.2, z0 + 0.2, z0 + 0.45, "#BCD4A8", 0));
    const cabeza = (u: number, z: number, r: number, mancha: string) => {
      out.push(circuloPared("v", 0.008, u - r * 0.85, z + r * 0.35, r * 0.4, "#F6EAD6", 1)); // oreja
      out.push(circuloPared("v", 0.008, u + r * 0.85, z + r * 0.35, r * 0.4, "#F6EAD6", 1));
      out.push(circuloPared("v", 0.009, u, z, r, "#FFF8EC", 1.2));
      out.push(circuloPared("v", 0.01, u - r * 0.45, z + r * 0.45, r * 0.35, mancha, 0));
      out.push(circuloPared("v", 0.011, u, z - r * 0.45, r * 0.5, "#F4A6A0", 1)); // hocico
      for (const d of [-0.35, 0.35]) out.push(circuloPared("v", 0.011, u + r * d, z + r * 0.12, r * 0.12, T, 0));
    };
    // los papás arriba en las puntas; abajo el hermano, la vaquita (al medio, más chica) y la hermana
    const um = (u0 + u1) / 2;
    cabeza(u0 + 0.42, z0 + 0.84, 0.18, "#B98754");
    cabeza(u1 - 0.42, z0 + 0.86, 0.18, "#8C5A3C");
    cabeza(u0 + 0.5, z0 + 0.46, 0.13, "#B98754");
    cabeza(um, z0 + 0.42, 0.11, "#B98754");
    cabeza(u1 - 0.5, z0 + 0.46, 0.13, "#D4A16B");
  }
  // reloj de pared (pared derecha)
  {
    const uc = 7.4, zc = 4.1;
    out.push(circuloPared("v", 0.004, uc, zc, 0.55, C.terracota, 2));
    out.push(circuloPared("v", 0.005, uc, zc, 0.43, C.crema, 1.4));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      out.push(linea([uc + Math.cos(a) * 0.34, 0.006, zc + Math.sin(a) * 0.34], [uc + Math.cos(a) * 0.4, 0.006, zc + Math.sin(a) * 0.4], T, 1.4));
    }
    out.push(linea([uc, 0.006, zc], [uc, 0.006, zc + 0.3], T, 2.2));
    out.push(linea([uc, 0.006, zc], [uc + 0.2, 0.006, zc - 0.06], T, 2.2));
  }
  out.push(...cantosParedes());

  parte("alfombra");
  // mantel de picnic (como en los videos): cuadrillé naranja sobre crema, con borde naranja
  out.push(rectZ(0.001, al.u0, al.u1, al.v0, al.v1, C.terracota, 2));
  out.push(rectZ(0.002, al.u0 + 0.18, al.u1 - 0.18, al.v0 + 0.18, al.v1 - 0.18, C.crema, 1.2));
  {
    const [u0, u1, v0, v1] = [al.u0 + 0.18, al.u1 - 0.18, al.v0 + 0.18, al.v1 - 0.18];
    const paso = 0.56, ancho = 0.28, tinte = "rgba(229,157,69,0.42)";
    for (let u = u0 + 0.14; u + ancho <= u1; u += paso) out.push(rectZ(0.003, u, u + ancho, v0, v1, tinte, 0));
    for (let v = v0 + 0.14; v + ancho <= v1; v += paso) out.push(rectZ(0.003, u0, u1, v, v + ancho, tinte, 0));
  }
  // flecos en los extremos
  for (let v = al.v0 + 0.12; v < al.v1; v += 0.22) {
    out.push(linea([al.u0, v, 0], [al.u0 - 0.2, v, 0], C.terracotaOsc, 1.6));
    out.push(linea([al.u1, v, 0], [al.u1 + 0.2, v, 0], C.terracotaOsc, 1.6));
  }

  parte("sombras");
  const sombra = "rgba(110,70,35,0.14)";
  out.push(rectZ(0.006, mesa.u0 + 0.15, mesa.u1 + 0.3, mesa.v0 + 0.15, mesa.v1 + 0.35, sombra, 0));
  out.push(rectZ(0, sofa.u0, sofa.u1 + 0.2, 0, sofa.v1 + 0.25, sombra, 0));
  out.push(rectZ(0, 0, mt.u1 + 0.25, mt.v0, mt.v1 + 0.15, sombra, 0));
  out.push(rectZ(0, 8.9, 9.85, 0, 1.0, "rgba(110,70,35,0.10)", 0));

  parte("tele");
  pieza("tele", () => {
    const tela = { a: C.negro, i: C.negroOsc, d: "#3E3936" };
    for (const v of [mt.v0 + 0.1, mt.v1 - 0.22]) out.push(caja(mt.u1 - 0.22, mt.u1 - 0.1, v, v + 0.12, 0, 0.14, C.madera, 1.2));
    out.push(caja(mt.u0, mt.u1, mt.v0, mt.v1, 0.14, mt.alto, C.madera));
    // dos puertas con tirador en el frente (u = u1)
    const mitad = (mt.v0 + mt.v1) / 2;
    for (const [a, b] of [[mt.v0 + 0.12, mitad - 0.05], [mitad + 0.05, mt.v1 - 0.12]] as [number, number][]) {
      out.push(rectU(mt.u1 + 0.001, a, b, 0.3, mt.alto - 0.14, C.madera.i, 1.4));
      out.push(rectU(mt.u1 + 0.002, a + 0.12, b - 0.12, 0.42, mt.alto - 0.26, C.madera.d, 1.2));
    }
    for (const v of [mitad - 0.22, mitad + 0.22]) {
      const k = proyectar(mt.u1 + 0.01, v, 0.72);
      out.push(`<circle cx="${f(k.x)}" cy="${f(k.y)}" r="2.8" fill="${C.oro}" ${trazo(1)}/>`);
    }
    // la tele 电视 sobre su pie
    const [tv0, tv1, tz0, tz1] = [tv.v0, tv.v1, tv.z0, tv.z1];
    out.push(caja(0.18, 0.55, 2.75, 3.25, mt.alto, mt.alto + 0.08, tela, 1.4));
    out.push(caja(0.3, 0.42, 2.94, 3.06, mt.alto + 0.08, tz0 + 0.1, tela, 1.2));
    out.push(caja(tv.u0, tv.u1, tv0, tv1, tz0, tz1, tela, 1.8));
    const [gP, uP] = degradado("#5B6770", "#2F363B", true);
    defs.push(gP);
    out.push(rectU(tv.u1 + 0.001, tv0 + tv.marco, tv1 - tv.marco, tz0 + tv.marco, tz1 - tv.marco, uP, 1.2));
    out.push(linea([0.402, tv0 + 0.35, tz1 - 0.3], [0.402, tv0 + 0.75, tz1 - 0.75], "#ffffff", 2.2, 'opacity="0.35"'));
    out.push(linea([0.402, tv0 + 0.55, tz1 - 0.25], [0.402, tv0 + 0.85, tz1 - 0.6], "#ffffff", 1.8, 'opacity="0.25"'));
    // florero en la punta del mueble
    const p = proyectar(0.42, 4.2, mt.alto);
    out.push(cilindro(p.x, p.y, 7, 16, C.terracota, C.terracotaOsc, 1.5));
    out.push(`<path d="M${f(p.x)} ${f(p.y - 16)} q-9 -12 -3 -22 q6 8 3 22 q4 -14 11 -16 q2 9 -11 16z" fill="${C.hoja}" ${trazo(1.3)}/>`);
  });

  parte("sofa");
  pieza("sofa", () => {
    const { u0, u1, v1 } = sofa, br = 0.42;
    for (const [u, v] of [[u0 + 0.08, 0.08], [u1 - 0.2, 0.08], [u0 + 0.08, v1 - 0.18], [u1 - 0.2, v1 - 0.18]]) out.push(caja(u, u + 0.12, v, v + 0.12, 0, 0.18, C.madera, 1.2));
    out.push(caja(u0, u1, 0.03, 0.45, 0.18, 2.05, TELA)); // respaldo
    out.push(caja(u0, u0 + br, 0.03, v1, 0.18, 1.3, TELA)); // brazo izquierdo
    out.push(caja(u0 + br, u1 - br, 0.45, v1 - 0.03, 0.18, 0.8, TELA)); // base
    const um = (u0 + u1) / 2;
    for (const [a, b] of [[u0 + br, um], [um, u1 - br]]) out.push(caja(a + 0.02, b - 0.02, 0.45, 0.72, 0.8, 1.8, TELA_CLARA, 1.6)); // cojines del respaldo
    for (const [a, b] of [[u0 + br, um], [um, u1 - br]]) out.push(caja(a + 0.02, b - 0.02, 0.72, v1 - 0.02, 0.8, 1.08, TELA_CLARA, 1.6)); // cojines del asiento
    // cojines de color, apoyados atrás
    out.push(cojin(u0 + br + 0.12, u0 + br + 0.66, 0.8, 1.06, 1.68, FICHAS[0].i));
    out.push(cojin(u1 - br - 0.66, u1 - br - 0.12, 0.8, 1.06, 1.68, FICHAS[1].i));
    out.push(caja(u1 - br, u1, 0.03, v1, 0.18, 1.3, TELA)); // brazo derecho
  });

  const silla = (id: SillaId) => {
    const { u, v, respaldo } = SILLAS_LIVING[id];
    pieza(`silla_${id}`, () => out.push(...sillaComedor(u, v, respaldo)));
  };
  parte("sillas");
  silla("atras");
  silla("izquierda");

  parte("mesa");
  pieza("mesa", () => {
    const { u0, u1, v0, v1, alto, grosor } = mesa;
    const pata = (u: number, v: number) => caja(u, u + 0.16, v, v + 0.16, 0, alto - grosor, C.madera, 1.5);
    out.push(pata(u0 + 0.12, v0 + 0.12), pata(u1 - 0.28, v0 + 0.12), pata(u0 + 0.12, v1 - 0.28), pata(u1 - 0.28, v1 - 0.28));
    out.push(caja(u0, u1, v0, v1, alto - grosor, alto, C.madera));
    // veta del tablero
    for (const v of [v0 + 0.6, v0 + 1.2, v0 + 1.8]) out.push(linea([u0 + 0.15, v, alto], [u1 - 0.15, v, alto], C.madera.d, 1.1, 'opacity="0.6"'));
    // fichas de colores, sin letras (las pone el juego encima)
    const fichas: [number, number][] = [[4.85, 4.55], [5.7, 4.7], [6.6, 4.5], [7.15, 5.0], [4.75, 5.4], [5.5, 5.35], [6.35, 5.3], [7.1, 5.85], [5.0, 6.15], [5.9, 6.05], [6.6, 6.15]];
    fichas
      .map(([u, v], i) => ({ u, v, c: FICHAS[i % FICHAS.length] }))
      .sort((a, b) => a.u + a.v - (b.u + b.v))
      .forEach(({ u, v, c }) => {
        const s = 0.18;
        out.push(caja(u - s, u + s, v - s, v + s, alto, alto + 0.05, c, 1.3));
        out.push(rectZ(alto + 0.051, u - s + 0.06, u + s - 0.06, v - s + 0.06, v + s - 0.06, "rgba(255,255,255,0.45)", 0));
      });
  });

  parte("sillas_frente");
  silla("adelante");
  silla("derecha");

  parte("planta");
  pieza("planta", () => out.push(...planta(PLANTA_LIVING.u, PLANTA_LIVING.v)));

  archivo("cuarto_living", [0, 0, 1000, 1000], 2000, defs, out.join(""), SALIDA_LIVING);
  // cada mueble con capa propia, en su archivo y con el mismo encuadre: el juego lo pone sobre la vaca cuando ella queda detrás
  for (const p of PIEZAS_LIVING) {
    const r = piezas.get(p.id);
    if (!r) throw new Error(`pieza sin dibujo: ${p.id}`);
    archivo(p.arte.split("/")[1], [0, 0, 1000, 1000], 2000, defs, out.slice(r[0], r[1]).join(""), SALIDA_LIVING);
  }
  escribirPartes("cuarto_living", partes, out, defs);
  return { defs, cuerpo: out.join("") };
}

/** La mesa del living vista desde arriba: tablero de madera con veta y borde, sin fichas (las pone el juego). */
function mesaArriba() {
  const defs: string[] = [];
  const out: string[] = [];
  const [gM, uM] = degradado(C.madera.a, "#DDAD78", true);
  defs.push(gM);
  defs.push(`<clipPath id="tablero"><rect x="62" y="62" width="876" height="876" rx="22"/></clipPath>`);
  // canto del tablero (más oscuro) y la cubierta
  out.push(`<rect x="24" y="24" width="952" height="952" rx="44" fill="${C.madera.d}" ${trazo(8)}/>`);
  out.push(`<rect x="62" y="62" width="876" height="876" rx="22" fill="${uM}" ${trazo(5)}/>`);
  // tablas, con su veta
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const tablas = 5, alto = 876 / tablas;
  const veta: string[] = [];
  for (let i = 0; i < tablas; i++) {
    const y0 = 62 + i * alto;
    if (i > 0) veta.push(`<path d="M62 ${f(y0)} L938 ${f(y0)}" stroke="${C.madera.d}" stroke-width="4"/>`);
    for (let j = 0; j < 4; j++) {
      const y = y0 + alto * (0.2 + j * 0.2) + (azar() - 0.5) * 10;
      const a = (azar() - 0.5) * 36, b = (azar() - 0.5) * 36, x0 = 40 + azar() * 260, x1 = 700 + azar() * 260;
      veta.push(`<path d="M${f(x0)} ${f(y)} C ${f(x0 + 220)} ${f(y + a)}, ${f(x1 - 220)} ${f(y - b)}, ${f(x1)} ${f(y + a / 3)}" fill="none" stroke="${C.madera.d}" stroke-width="2.6" stroke-linecap="round" opacity="0.45"/>`);
    }
    // un nudo por tabla, con su veta que lo rodea
    const nx = 140 + azar() * 720, ny = y0 + alto * (0.35 + azar() * 0.3);
    veta.push(`<ellipse cx="${f(nx)}" cy="${f(ny)}" rx="16" ry="8" fill="${C.madera.i}" stroke="${C.madera.d}" stroke-width="2.6" opacity="0.8"/>`);
    veta.push(`<ellipse cx="${f(nx)}" cy="${f(ny)}" rx="30" ry="15" fill="none" stroke="${C.madera.d}" stroke-width="2" opacity="0.4"/>`);
  }
  // luz desde la izquierda, como en el cuarto
  veta.push(`<path d="M120 110 L330 110" stroke="#FFF6E6" stroke-width="10" stroke-linecap="round" opacity="0.6"/>`);
  veta.push(`<path d="M110 150 L220 150" stroke="#FFF6E6" stroke-width="7" stroke-linecap="round" opacity="0.45"/>`);
  out.push(`<g clip-path="url(#tablero)">${veta.join("")}</g>`);
  out.push(`<rect x="62" y="62" width="876" height="876" rx="22" fill="none" ${trazo(5)}/>`);
  archivo("mesa_arriba", [0, 0, 1000, 1000], 2000, defs, out.join(""), SALIDA_LIVING);
}

// =====================================================================================
// OBJETOS: cada capa en un archivo con el cuadro del objeto en coordenadas del cuarto
// =====================================================================================
function vistaDe(id: ObjetoId): [number, number, number, number] {
  const o = OBJETOS[id];
  return [o.x - o.w / 2, o.y - o.w / 2, o.w, o.w];
}
/** Dibuja en px relativos al punto de apoyo del objeto. */
function enApoyo(id: ObjetoId, s: string): string {
  const a = OBJETOS[id].apoyo;
  return `<g transform="translate(${f(a.x)} ${f(a.y)})">${s}</g>`;
}
function capas(id: ObjetoId, lista: Record<string, { defs?: string[]; cuerpo: string }>) {
  for (const [nombre, c] of Object.entries(lista)) archivo(`${id}_${nombre}`, vistaDe(id), 1024, c.defs ?? [], enApoyo(id, c.cuerpo));
}
/** Espeja un objeto sobre su apoyo: lo dibujado para una pared queda para la otra. */
const espejoObj = (s: string) => `<g transform="scale(-1 1)">${s}</g>`;
const sombraObj = (rx: number) => `<ellipse cx="0" cy="0" rx="${rx}" ry="${rx / 2.6}" fill="rgba(90,55,30,0.18)"/>`;

function manzana() {
  const [g, u] = degradado("#F06A57", "#C23F35");
  const cuerpo = `M0 -24 C-6 -29 -16 -27 -16 -15 C-16 -5 -8 1 -3 0 Q0 -1 3 0 C8 1 16 -5 16 -15 C16 -27 6 -29 0 -24 Z`;
  const entera = `${sombraObj(15)}<path d="${cuerpo}" fill="${u}" ${trazo(1.8)}/><ellipse cx="-8" cy="-18" rx="3" ry="4.5" fill="#fff" opacity="0.75"/><path d="M0 -24 Q1 -30 3 -33" fill="none" ${trazo(2)}/><path d="M2 -30 Q9 -35 13 -30 Q7 -26 2 -30 Z" fill="${C.hoja}" ${trazo(1.4)}/>`;
  const mugre = `<g fill="#9C7A4E" opacity="0.85"><ellipse cx="-7" cy="-10" rx="3.5" ry="2.5"/><ellipse cx="6" cy="-6" rx="3" ry="2"/><ellipse cx="8" cy="-17" rx="2.5" ry="2"/><ellipse cx="-2" cy="-4" rx="2" ry="1.5"/><circle cx="-11" cy="-15" r="1.4"/></g>`;
  const mitad = (lado: -1 | 1) => {
    const x = lado * 9;
    return `<g transform="translate(${x} 0) scale(${lado} 1)">${sombraObj(10)}<path d="M-12 -4 Q-13 -14 -2 -16 L10 -10 Q12 0 2 2 Q-8 2 -12 -4 Z" fill="${u}" ${trazo(1.6)}/><ellipse cx="0" cy="-8" rx="9.5" ry="6.5" fill="#FBEFD4" ${trazo(1.4)} transform="rotate(-20 0 -8)"/><path d="M0 -12 q-3 4 0 8 q3 -4 0 -8" fill="#F3DDB0" stroke="none"/><ellipse cx="-1.5" cy="-8" rx="1.2" ry="2" fill="${T}"/><ellipse cx="2" cy="-7" rx="1.2" ry="2" fill="${T}"/></g>`;
  };
  capas("pingguo", {
    entera: { defs: [g], cuerpo: entera },
    mugre: { cuerpo: mugre },
    mitad_izq: { defs: [g], cuerpo: mitad(-1) },
    mitad_der: { defs: [g], cuerpo: mitad(1) },
  });
}

function vaso() {
  const rx = 11, h = 30;
  const liquido = (c1: string, c2: string, alto: number) => {
    const ry = rx / 2;
    const r2 = rx - 1.6;
    return `<path d="M${-r2} ${-alto} L${-r2} -2 A${r2} ${r2 / 2} 0 0 0 ${r2} -2 L${r2} ${-alto} Z" fill="${c1}" stroke="none"/><ellipse cx="0" cy="${-alto}" rx="${r2}" ry="${ry - 0.8}" fill="${c2}" stroke="none"/>`;
  };
  const vidrio = `${sombraObj(13)}<path d="M${-rx} ${-h} L${-rx + 1} -1 A${rx - 1} ${(rx - 1) / 2} 0 0 0 ${rx - 1} -1 L${rx} ${-h}" fill="rgba(220,240,248,0.35)" ${trazo(1.8)}/><ellipse cx="0" cy="${-h}" rx="${rx}" ry="${rx / 2}" fill="rgba(240,250,253,0.4)" ${trazo(1.6)}/><path d="M-6 ${-h + 6} L-5 -5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/><path d="M${-rx + 1.5} -3 A${rx - 2.5} ${(rx - 2.5) / 2} 0 0 0 ${rx - 1.5} -3" fill="none" stroke="${T}" stroke-width="1" opacity="0.5"/>`;
  capas("beizi", {
    agua: { cuerpo: liquido("rgba(127,195,232,0.85)", "#A9DBF2", 20) },
    te: { cuerpo: liquido("rgba(201,142,58,0.9)", "#DDB06A", 20) },
    vaso: { cuerpo: vidrio },
    mugre: { cuerpo: `${liquido("rgba(176,150,100,0.55)", "rgba(196,170,120,0.7)", 5)}<g fill="#9C7A4E" opacity="0.7"><circle cx="-4" cy="-12" r="1.4"/><circle cx="5" cy="-17" r="1.1"/><circle cx="2" cy="-9" r="1"/></g>` },
  });
}

function bol() {
  const R = 23, top = -19;
  const [g, u] = degradado("#FFFFFF", "#E5E0D4");
  const bol = `${sombraObj(17)}<path d="M${-R} ${top} Q${-R + 2} -3 -8 -1 L-8 1 A8 4 0 0 0 8 1 L8 -1 Q${R - 2} -3 ${R} ${top} Z" fill="${u}" ${trazo(1.8)}/><path d="M${-R + 3} ${top + 6} Q0 ${top + 14} ${R - 3} ${top + 6}" fill="none" stroke="#4C7FC9" stroke-width="2.2"/><path d="M-14 ${top + 11} q4 -4 8 0 t8 0 t8 0" fill="none" stroke="#4C7FC9" stroke-width="1.5"/><ellipse cx="0" cy="${top}" rx="${R}" ry="${R / 2}" fill="#F4F0E8" ${trazo(1.8)}/><ellipse cx="0" cy="${top + 1.5}" rx="${R - 3}" ry="${(R - 3) / 2}" fill="#E7E1D5" stroke="none"/>`;
  const arroz = `<path d="M${-R + 3} ${top} Q${-R + 6} ${top - 13} 0 ${top - 14} Q${R - 6} ${top - 13} ${R - 3} ${top} Q0 ${top + 9} ${-R + 3} ${top} Z" fill="#FFFDF6" ${trazo(1.6)}/>${[[-9, -6], [-3, -10], [4, -7], [10, -4], [-12, -2], [2, -2], [7, -11], [-6, -1]].map(([x, y]) => `<ellipse cx="${x}" cy="${top + y}" rx="1.8" ry="1" fill="none" stroke="#D9CDB4" stroke-width="1"/>`).join("")}`;
  const mugre = `<ellipse cx="0" cy="${top + 2}" rx="${R - 6}" ry="${(R - 6) / 2.3}" fill="rgba(170,135,85,0.45)"/>${[[-8, 1], [5, 3], [10, -1], [-2, 5]].map(([x, y]) => `<ellipse cx="${x}" cy="${top + y}" rx="1.8" ry="1" fill="#FFFDF6" stroke="${T}" stroke-width="0.6"/>`).join("")}`;
  capas("wan", { bol: { defs: [g], cuerpo: bol }, arroz: { cuerpo: arroz }, mugre: { cuerpo: mugre } });
}

function plato() {
  const plato = `${sombraObj(27)}<ellipse cx="0" cy="-2" rx="31" ry="15" fill="#E7E3DA" ${trazo(1.8)}/><ellipse cx="0" cy="-5" rx="31" ry="15" fill="#FFFFFF" ${trazo(1.8)}/><ellipse cx="0" cy="-5" rx="27" ry="12.8" fill="none" stroke="#7DA5D8" stroke-width="1.6"/><ellipse cx="0" cy="-4" rx="19" ry="8.6" fill="#F3F1EC" stroke="#E2DED4" stroke-width="1"/>`;
  const jiaozi = (x: number, y: number, r: number) =>
    `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-11 2 Q-12 -9 0 -10 Q12 -9 11 2 Q0 6 -11 2 Z" fill="#F8EEDA" ${trazo(1.4)}/><path d="M-7 -6 q1 3 0 5 M-3 -8 q1 3 0 6 M1 -8 q1 3 0 6 M5 -7 q1 3 0 5" fill="none" stroke="#D8C29A" stroke-width="1.1"/><path d="M-10 1 Q0 4 10 1" fill="none" stroke="#E5D2AE" stroke-width="1.4"/></g>`;
  const relleno = [jiaozi(-9, -7, -12), jiaozi(8, -9, 10), jiaozi(-1, -1, 4), jiaozi(13, -1, 24)].join("");
  const mugre = `<path d="M-14 -6 q6 -5 14 -2 q8 3 4 6 q-8 3 -16 1 q-5 -2 -2 -5z" fill="rgba(150,85,45,0.55)"/><g fill="#C9A672"><circle cx="9" cy="-8" r="1.5"/><circle cx="12" cy="-3" r="1.1"/><circle cx="-4" cy="-10" r="1.2"/></g>`;
  capas("panzi", { plato: { cuerpo: plato }, jiaozi: { cuerpo: relleno }, mugre: { cuerpo: mugre } });
}

function palillos() {
  const dir = [0.894, 0.447], per = [-0.447, 0.894];
  const palo = (o: number) => {
    const cx = per[0] * o, cy = per[1] * o - 6;
    const a = [cx - dir[0] * 24, cy - dir[1] * 24], b = [cx + dir[0] * 24, cy + dir[1] * 24];
    const m = [cx - dir[0] * 13, cy - dir[1] * 13];
    return `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}" stroke="${T}" stroke-width="5.6" stroke-linecap="round"/><path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}" stroke="#D59A5E" stroke-width="3.4" stroke-linecap="round"/><path d="M${f(a[0])} ${f(a[1])} L${f(m[0])} ${f(m[1])}" stroke="${C.rojo}" stroke-width="3.4" stroke-linecap="round"/>`;
  };
  const apoyo = `<path d="M-19 -10 l7 -3 l7 3 l-7 4 z" fill="#B7B666" ${trazo(1.2)}/><path d="M-19 -10 l0 3 l7 4 l0 -3 z" fill="#8DAE7B" ${trazo(1.2)}/>`;
  capas("kuaizi", { palillos: { cuerpo: espejoObj(`<ellipse cx="0" cy="0" rx="24" ry="7" fill="rgba(90,55,30,0.14)"/>${apoyo}${palo(-2.5)}${palo(3)}`) } });
}

function tetera() {
  const [g, u] = degradado("#B9DDCD", "#7FAF9C");
  const cuerpo = `${sombraObj(20)}<path d="M-25 -16 Q-33 -16 -32 -24 Q-31 -31 -19 -27" fill="none" stroke="${T}" stroke-width="5.4" stroke-linecap="round"/><path d="M-25 -16 Q-33 -16 -32 -24 Q-31 -31 -19 -27" fill="none" stroke="#8DBFAC" stroke-width="3" stroke-linecap="round"/><path d="M15 -14 Q22 -16 25 -26 L29 -26 Q27 -12 17 -7 Z" fill="#9CCAB8" ${trazo(1.6)}/><path d="M-18 -3 Q-24 -16 -16 -26 Q0 -34 16 -26 Q24 -16 18 -3 Q0 3 -18 -3 Z" fill="${u}" ${trazo(1.8)}/><path d="M-19 -14 Q0 -8 19 -14" fill="none" stroke="#FFF8EC" stroke-width="2"/><path d="M-14 -11 q3 -3 6 0 t6 0 t6 0 t6 0" fill="none" stroke="#E59D45" stroke-width="1.4"/><ellipse cx="0" cy="-27" rx="11" ry="4.6" fill="#A9D3C2" ${trazo(1.6)}/><ellipse cx="0" cy="-32" rx="4" ry="3.4" fill="#E59D45" ${trazo(1.4)}/><ellipse cx="-9" cy="-20" rx="3" ry="4.5" fill="#fff" opacity="0.6"/><ellipse cx="0" cy="-1" rx="12" ry="3.5" fill="none" stroke="${T}" stroke-width="1.2" opacity="0.5"/>`;
  capas("chahu", { tetera: { defs: [g], cuerpo } });
}

function olla() {
  const R = 29, h = 21;
  const [g, u] = degradado("#7FA898", "#4F7668");
  const olla = `${sombraObj(30)}<path d="M${-R - 7} ${-h + 3} q-4 0 -4 4 q0 4 5 3 L${-R} ${-h + 7}" fill="#5C8576" ${trazo(1.6)}/><path d="M${R + 7} ${-h + 3} q4 0 4 4 q0 4 -5 3 L${R} ${-h + 7}" fill="#4F7668" ${trazo(1.6)}/><path d="M${-R} ${-h} L${-R + 1} -3 A${R - 1} ${(R - 1) / 2} 0 0 0 ${R - 1} -3 L${R} ${-h} Z" fill="${u}" ${trazo(1.8)}/><path d="M${-R + 1} ${-h + 7} A${R - 1} ${(R - 1) / 2} 0 0 0 ${R - 1} ${-h + 7}" fill="none" stroke="#3F5F54" stroke-width="1.4"/><ellipse cx="0" cy="${-h}" rx="${R}" ry="${R / 2}" fill="#9CC0B1" ${trazo(1.8)}/><ellipse cx="0" cy="${-h + 1}" rx="${R - 3.5}" ry="${(R - 3.5) / 2}" fill="#33443E" stroke="none"/><ellipse cx="-17" cy="${-h + 9}" rx="3" ry="5" fill="#fff" opacity="0.35"/>`;
  const arroz = `<path d="M${-R + 4} ${-h + 1} Q${-R + 8} ${-h - 12} 0 ${-h - 13} Q${R - 8} ${-h - 12} ${R - 4} ${-h + 1} Q0 ${-h + 13} ${-R + 4} ${-h + 1} Z" fill="#FFFDF6" ${trazo(1.6)}/>${[[-12, -4], [-4, -8], [5, -6], [13, -3], [-8, 2], [3, 1], [9, -9]].map(([x, y]) => `<ellipse cx="${x}" cy="${-h + y}" rx="2" ry="1.1" fill="none" stroke="#D9CDB4" stroke-width="1"/>`).join("")}`;
  const mugre = `<ellipse cx="0" cy="${-h + 2}" rx="${R - 7}" ry="${(R - 7) / 2.3}" fill="rgba(170,120,70,0.6)"/><path d="M-10 ${-h + 6} q2 6 0 9 M8 ${-h + 7} q2 5 0 7" fill="none" stroke="rgba(150,100,55,0.8)" stroke-width="2.4" stroke-linecap="round"/>`;
  capas("guo", { olla: { defs: [g], cuerpo: olla }, arroz: { cuerpo: arroz }, mugre: { cuerpo: mugre } });
}

/** Refri: dibujado a escala del cuarto, con las coordenadas de MUEBLES.refri. La puerta gira sobre su borde del fondo. */
/** Lo que va encima del refri, en las coordenadas del dibujo sin espejar (ver `refri`). */
function sobreRefri(): string {
  const { u0, alto } = MUEBLES.refri;
  // planta en macetero de barro, con dos guías que cuelgan
  const p = proyectar(0.95, u0 + 0.5, alto);
  const hoja = (x: number, y: number, giro: number, col: string) =>
    `<path d="M0 0 Q6 -6 0 -13 Q-6 -6 0 0 Z" fill="${col}" ${trazo(1.1)} transform="translate(${f(p.x + x)} ${f(p.y + y)}) rotate(${giro})"/>`;
  const planta =
    cilindro(p.x, p.y, 9, 11, G.naranja, G.chocolate, 1.6) +
    `<path d="M${f(p.x + 6)} ${f(p.y - 11)} q11 2 11 17 M${f(p.x - 6)} ${f(p.y - 11)} q-9 1 -10 10" fill="none" stroke="${G.jade}" stroke-width="1.6" stroke-linecap="round"/>` +
    [[-4, -11, -38, G.menta], [4, -11, 34, G.menta], [0, -10, 0, G.jade], [-8, -8, -80, G.jade], [8, -9, 78, G.jade], [16, -2, 120, G.menta], [17, 6, 165, G.jade], [-15, -2, -150, G.menta]]
      .map(([x, y, r, c]) => hoja(x as number, y as number, r as number, c as string)).join("");
  // lechera de campo: cuerpo ancho, hombro, cuello, tapa y dos asas
  const q = proyectar(0.95, u0 + 1.35, alto), x = q.x, y = q.y;
  const asa = (s: number) => `<path d="M${f(x + s * 7)} ${f(y - 29)} q${s * 10} 0 ${s * 6} 11" fill="none" stroke="${G.chocolate}" stroke-width="4.2" stroke-linecap="round"/><path d="M${f(x + s * 7)} ${f(y - 29)} q${s * 10} 0 ${s * 6} 11" fill="none" stroke="${G.jade}" stroke-width="2" stroke-linecap="round"/>`;
  const lechera =
    asa(-1) + asa(1) +
    `<path d="M${f(x - 12)} ${f(y)} L${f(x - 12)} ${f(y - 18)} Q${f(x - 12)} ${f(y - 25)} ${f(x - 6.5)} ${f(y - 28)} L${f(x - 6.5)} ${f(y - 34)} L${f(x + 6.5)} ${f(y - 34)} L${f(x + 6.5)} ${f(y - 28)} Q${f(x + 12)} ${f(y - 25)} ${f(x + 12)} ${f(y - 18)} L${f(x + 12)} ${f(y)} A12 6 0 0 1 ${f(x - 12)} ${f(y)} Z" fill="${G.menta}" ${trazo(1.7)}/>` +
    `<path d="M${f(x - 12)} ${f(y - 15)} A12 6 0 0 0 ${f(x + 12)} ${f(y - 15)} M${f(x - 12)} ${f(y - 4)} A12 6 0 0 0 ${f(x + 12)} ${f(y - 4)}" fill="none" stroke="${G.papel}" stroke-width="2"/>` +
    `<ellipse cx="${f(x)}" cy="${f(y - 34)}" rx="8.6" ry="4" fill="${G.jade}" ${trazo(1.5)}/><ellipse cx="${f(x)}" cy="${f(y - 37)}" rx="3" ry="1.8" fill="${G.papel}" ${trazo(1.1)}/>` +
    `<path d="M${f(x - 8)} ${f(y - 18)} L${f(x - 8)} ${f(y - 2)}" stroke="${G.papel}" stroke-width="2" stroke-linecap="round" opacity="0.7"/>`;
  return planta + lechera;
}

function refri() {
  // contra la pared derecha: se dibuja como si estuviera en la izquierda (la puerta hacia u+) y se espeja.
  // Al espejarlo la cara `i` queda a la derecha: por eso es la más oscura.
  const k = MUEBLES.refri, r = { u0: k.v0, u1: k.v1, v0: k.u0, v1: k.u1, alto: k.alto };
  const v = (a: number, b: number) => [a, b] as const;
  const col = { a: G.papel, i: G.crema, d: G.cremaClara };
  const vb = vistaDe("bingxiang");
  const cuerpo =
    caja(r.u0 + 0.1, r.u1 - 0.1, r.v0 + 0.1, r.v1 - 0.1, 0, 0.12, { a: C.negro, i: C.negroOsc, d: C.negroOsc }, 1.4) +
    caja(r.u0, r.u1, r.v0, r.v1, 0.12, r.alto, col) +
    // hueco interior (se ve cuando la puerta se abre)
    rectU(r.u1 + 0.001, r.v0 + 0.12, r.v1 - 0.12, 0.3, r.alto - 0.15, G.crema, 1.6) +
    // encima: una planta que cuelga y una lechera de campo (el gato se esconde al otro lado)
    sobreRefri();
  const [vi0, vi1, zi0, zi1] = [r.v0 + 0.22, r.v1 - 0.22, 0.4, r.alto - 0.25];
  const uI = r.u1 + 0.002;
  const repisas = [1.45, 2.55, 3.65];
  const cosas: string[] = [];
  cosas.push(rectU(uI, vi0, vi1, zi0, zi1, "#F6F9F2", 1.4));
  cosas.push(rectU(uI, vi0, vi1, zi1 - 0.25, zi1, "#FFFBE6", 0));
  for (const z of repisas) cosas.push(linea([uI, vi0, z], [uI, vi1, z], "#C9D6C0", 2.6));
  // botellas, huevos, leche, verduras, queso — planos sobre la cara del refri
  const enCara = (vv: number, z: number) => proyectar(uI, vv - 6.1 + r.v0, z);
  const bot = (vv: number, color: string) => {
    const p = enCara(vv, repisas[2]);
    return `<path d="M${f(p.x - 5)} ${f(p.y)} L${f(p.x - 5)} ${f(p.y - 26)} Q${f(p.x)} ${f(p.y - 36)} ${f(p.x + 5)} ${f(p.y - 26)} L${f(p.x + 5)} ${f(p.y)} Z" fill="${color}" ${trazo(1.4)} transform="translate(${f(p.x)} ${f(p.y)}) skewY(-26.57) translate(${f(-(p.x))} ${f(-(p.y))})"/>`;
  };
  cosas.push(bot(6.65, "#8FC1DE"), bot(6.95, "#E7A25C"), bot(7.25, "#F4F0E2"));
  {
    const p = enCara(7.85, repisas[2]);
    cosas.push(`<g transform="translate(${f(p.x)} ${f(p.y)}) skewY(-26.57)"><rect x="-9" y="-20" width="18" height="20" fill="#FFFFFF" ${trazo(1.4)}/><path d="M-9 -20 L0 -27 L9 -20" fill="#E9F2FA" ${trazo(1.4)}/><rect x="-6" y="-14" width="12" height="7" fill="#7DA5D8" stroke="none"/></g>`);
  }
  for (const vv of [6.7, 6.95, 7.2, 7.45]) {
    const p = enCara(vv, repisas[1]);
    cosas.push(`<ellipse cx="${f(p.x)}" cy="${f(p.y - 6)}" rx="5" ry="6.5" fill="#FBF3E3" ${trazo(1.2)}/>`);
  }
  {
    const p = enCara(7.95, repisas[1]);
    cosas.push(`<path d="M${f(p.x - 14)} ${f(p.y)} Q${f(p.x - 16)} ${f(p.y - 20)} ${f(p.x)} ${f(p.y - 22)} Q${f(p.x + 16)} ${f(p.y - 20)} ${f(p.x + 14)} ${f(p.y)} Z" fill="${C.hoja}" ${trazo(1.4)}/><path d="M${f(p.x)} ${f(p.y - 2)} L${f(p.x)} ${f(p.y - 18)} M${f(p.x)} ${f(p.y - 8)} l-7 -5 M${f(p.x)} ${f(p.y - 12)} l7 -5" fill="none" stroke="${C.hojaOsc}" stroke-width="1.4"/>`);
  }
  {
    const p = enCara(6.9, repisas[0]);
    cosas.push(`<g transform="translate(${f(p.x)} ${f(p.y)}) skewY(-26.57)"><path d="M-14 0 L14 0 L14 -12 L-14 -4 Z" fill="${C.mostaza}" ${trazo(1.4)}/><circle cx="-4" cy="-4" r="2" fill="#E5A93A"/><circle cx="6" cy="-6" r="1.6" fill="#E5A93A"/></g>`);
    const q = enCara(7.7, repisas[0]);
    cosas.push(`<circle cx="${f(q.x - 8)}" cy="${f(q.y - 8)}" r="8" fill="${C.rojo}" ${trazo(1.4)}/><circle cx="${f(q.x + 8)}" cy="${f(q.y - 9)}" r="8" fill="#F28C5A" ${trazo(1.4)}/>`);
  }
  {
    const p = enCara(7.3, 0.4);
    cosas.push(`<g transform="translate(${f(p.x)} ${f(p.y)}) skewY(-26.57)"><rect x="-28" y="-22" width="56" height="22" rx="3" fill="rgba(220,236,240,0.7)" ${trazo(1.4)}/><circle cx="-14" cy="-9" r="6" fill="#F28C5A" ${trazo(1)}/><circle cx="0" cy="-10" r="6" fill="#8DB36F" ${trazo(1)}/><circle cx="14" cy="-9" r="6" fill="#E8584A" ${trazo(1)}/></g>`);
  }
  // puerta: placa delgada delante de la cara del refri; bisagra en v0 (el borde de atrás)
  const [pv0, pv1] = v(r.v0 + 0.08, r.v1 - 0.06);
  const uP0 = r.u1, uP1 = r.u1 + 0.1;
  const puerta =
    caja(uP0, uP1, pv0, pv1, 0.2, r.alto - 0.08, col, 2) +
    rectU(uP1 + 0.001, pv0 + 0.15, pv1 - 0.15, 0.45, r.alto - 0.35, "none", 1.3) +
    rectU(uP1 + 0.002, pv0 + 0.25, pv1 - 0.25, 0.55, r.alto - 0.45, luzG(0.35), 0) + [1.55, 1.75].map((z) => linea([uP1 + 0.003, pv0 + 0.15, z], [uP1 + 0.003, pv1 - 0.15, z], z < 1.6 ? G.bermellon : G.jade, 2.6)).join("") +
    // manilla vertical cerca del borde libre (v1)
    (() => {
      const a = proyectar(uP1 + 0.02, pv1 - 0.32, 2.2), b = proyectar(uP1 + 0.02, pv1 - 0.32, 3.4);
      const d = `M${f(a.x)} ${f(a.y)} Q${f((a.x + b.x) / 2 + 9)} ${f((a.y + b.y) / 2 + 3)} ${f(b.x)} ${f(b.y)}`;
      return `<path d="${d}" fill="none" stroke="${T}" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${G.bermellon}" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${G.papel}" stroke-width="1.1" stroke-dasharray="2.4 2.6"/><circle cx="${f(a.x)}" cy="${f(a.y)}" r="3" fill="${G.naranja}" ${trazo(1)}/><circle cx="${f(b.x)}" cy="${f(b.y)}" r="3" fill="${G.naranja}" ${trazo(1)}/>`;
    })() +
    // en la puerta: foto, dibujo, lista e imanes (de cerca se ven en components/casa/refri/PuertaRefri.tsx)
    (() => {
      const en = (dv: number, z: number, s: string) => {
        const p = proyectar(uP1 + 0.003, pv0 + dv, z);
        return `<g transform="translate(${f(p.x)} ${f(p.y)}) skewY(-26.57)">${s}</g>`;
      };
      const iman = (x: number, y: number, col: string) => `<circle cx="${x}" cy="${y}" r="2.8" fill="${col}" ${trazo(0.9)}/>`;
      return (
        // foto
        en(0.75, 4.0, `<rect x="-14" y="-13" width="28" height="26" fill="${G.papel}" ${trazo(1.2)}/><rect x="-11" y="-10" width="22" height="16" fill="${G.lavanda}"/><ellipse cx="0" cy="0" rx="6" ry="5" fill="${G.papel}" ${trazo(0.9)}/><ellipse cx="0" cy="3" rx="3.4" ry="2" fill="${G.naranjaClara}" ${trazo(0.7)}/>${iman(0, -13, G.bermellon)}`) +
        // lista
        en(1.6, 3.55, `<rect x="-10" y="-15" width="20" height="30" fill="${G.papel}" ${trazo(1.2)}/><path d="M-6 -8 H6 M-6 -2 H6 M-6 4 H6 M-6 10 H2" stroke="${G.jade}" stroke-width="1.6" stroke-linecap="round"/>${iman(0, -15, G.naranja)}`) +
        // dibujo de una flor
        en(0.75, 2.9, `<rect x="-11" y="-11" width="22" height="22" fill="${G.cremaClara}" ${trazo(1.2)}/><path d="M0 8 V0" stroke="${G.jade}" stroke-width="1.8" stroke-linecap="round"/><circle cx="0" cy="-2" r="4.6" fill="${G.bermellon}"/><circle cx="0" cy="-2" r="1.8" fill="${G.naranjaClara}"/>${iman(0, -11, G.jade)}`) +
        // imanes sueltos
        en(1.25, 2.35, iman(0, 0, G.naranja)) + en(0.45, 2.15, iman(0, 0, G.jade))
      );
    })();

  for (const [nombre, cuerpo2] of [["cuerpo", cuerpo], ["interior", cosas.join("")], ["puerta", puerta]] as const)
    archivo(`bingxiang_${nombre}`, vb, 1024, [], espejo(cuerpo2));

  // dónde queda la bisagra dentro del cuadro (para la animación de la puerta en Casa.module.css)
  const bisagra = 2 * ISO.ox - proyectar(uP0, pv0, 0).x;
  console.log(`  bisagra de la puerta del refri: ${(((bisagra - vb[0]) / vb[2]) * 100).toFixed(1)}% del ancho del cuadro`);
  // cerrado, para la casa entera
  return espejo(cuerpo + puerta);
}

// =====================================================================================
// OBJETOS NUEVOS (Entrega 2)
// =====================================================================================
/** Punto relativo al apoyo del objeto, en unidades del cuarto (du, dv, dz) → px. */
const iso = (du: number, dv: number, dz = 0) => ({ x: (du - dv) * ISO.A, y: ((du + dv) * ISO.A) / 2 - dz * ISO.Z });
const caraR = (pts: P3[], fill: string, g = 1.6, extra = "") =>
  `<path d="${camino(pts.map((p) => iso(...p)))}" fill="${fill}" ${conTrazo(g, extra)}/>`;
/** Segmento relativo al apoyo. */
const segR = (a: P3, b: P3, color: string, g: number, extra = "") => {
  const p = iso(...a), q = iso(...b);
  return `<path d="M${f(p.x)} ${f(p.y)} L${f(q.x)} ${f(q.y)}" stroke="${color}" stroke-width="${g}" stroke-linecap="round" fill="none" ${extra}/>`;
};
/** Caja relativa al apoyo (mismas tres caras que `caja`). */
const cajaR = (u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, c: Colores, g = 1.4) =>
  caraR([[u0, v1, z0], [u1, v1, z0], [u1, v1, z1], [u0, v1, z1]], c.i, g) +
  caraR([[u1, v0, z0], [u1, v1, z0], [u1, v1, z1], [u1, v0, z1]], c.d, g) +
  caraR([[u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1]], c.a, g);
const NARANJA = { a: "#F7A24E", i: "#E07B2A", d: "#C9651E" };

/** Trocitos de zanahoria (cubitos) sobre el arroz de la olla y del bol: se ven junto con la capa `arroz`. */
function zanahorias() {
  const cubito = ([x, y]: number[]) =>
    `<g transform="translate(${x} ${y})"><path d="M-3 0 L-3 2.6 L0 4.1 L0 1.5 Z" fill="${NARANJA.i}" ${trazo(0.8)}/><path d="M3 0 L3 2.6 L0 4.1 L0 1.5 Z" fill="${NARANJA.d}" ${trazo(0.8)}/><path d="M-3 0 L0 -1.5 L3 0 L0 1.5 Z" fill="${NARANJA.a}" ${trazo(0.8)}/></g>`;
  capas("guo", { zanahoria: { cuerpo: [[-13, -25], [-4, -30], [6, -27], [12, -23], [-4, -22], [10, -31]].map(cubito).join("") } });
  capas("wan", { zanahoria: { cuerpo: [[-10, -25], [-2, -30], [7, -26], [11, -22], [-1, -21]].map(cubito).join("") } });
}

/** 咖啡杯: taza blanca con asa y franja terracota; el café humea. */
function taza() {
  const rx = 10, h = 18;
  const [g, u] = degradado("#FFFFFF", "#E2DCCF");
  const asaD = `M${rx - 1} -14 Q${rx + 9} -15 ${rx + 8} -9 Q${rx + 7} -4 ${rx - 1} -5`;
  const asa = `<path d="${asaD}" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/><path d="${asaD}" fill="none" stroke="#F4F0E8" stroke-width="2.6" stroke-linecap="round"/>`;
  const cuerpo = `M${-rx} ${-h} L${-rx + 1} -1 A${rx - 1} ${(rx - 1) / 2} 0 0 0 ${rx - 1} -1 L${rx} ${-h} Z`;
  const tazaSvg =
    `${sombraObj(13)}${asa}<path d="${cuerpo}" fill="${u}" ${trazo(1.8)}/>` +
    `<path d="M${-rx + 0.6} -9 A${rx - 0.6} ${(rx - 0.6) / 2} 0 0 0 ${rx - 0.6} -9" fill="none" stroke="${C.terracota}" stroke-width="3"/>` +
    `<ellipse cx="0" cy="${-h}" rx="${rx}" ry="${rx / 2}" fill="#F4F0E8" ${trazo(1.6)}/>` +
    `<ellipse cx="0" cy="${-h + 0.8}" rx="${rx - 2}" ry="${(rx - 2) / 2}" fill="#DCD3C3" stroke="none"/>` +
    `<path d="M-6 ${-h + 5} L-5.5 -5" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`;
  const humo = (x: number) => `<path d="M${x} -23 q-3 -3 0 -6 q3 -3 0 -6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`;
  const cafe = `<ellipse cx="0" cy="${-h + 0.8}" rx="${rx - 2}" ry="${(rx - 2) / 2}" fill="#7A4A2A" stroke="none"/><ellipse cx="-2" cy="${-h + 0.2}" rx="3" ry="1.2" fill="#A0703F" opacity="0.8"/>${humo(-3)}${humo(3)}`;
  const mugre = `<ellipse cx="0" cy="${-h + 1.4}" rx="${rx - 3.5}" ry="${(rx - 3.5) / 2.2}" fill="rgba(122,74,42,0.55)"/><path d="M-6 ${-h + 2.5} q0 4 0.5 7" fill="none" stroke="rgba(122,74,42,0.6)" stroke-width="2.2" stroke-linecap="round"/><g fill="#9C7A4E" opacity="0.8"><circle cx="4" cy="-12" r="1.2"/><circle cx="-2" cy="-6" r="1"/></g>`;
  capas("kafeibei", { taza: { defs: [g], cuerpo: tazaSvg }, cafe: { cuerpo: cafe }, mugre: { cuerpo: mugre } });
}

/** 灯: lámpara colgante sobre la mesa (el cordón sube hasta el borde del cuadro). `luz` = halo amarillo, encendida. */
function lampara() {
  const [g, u] = degradado("#EFA184", C.terracotaOsc);
  const lamparaSvg =
    `<path d="M0 -60 L0 -31" stroke="${T}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<rect x="-3.5" y="-34" width="7" height="5" rx="1.5" fill="${C.oro}" ${trazo(1.2)}/>` +
    `<path d="M-19 -14 Q-17 -29 0 -30 Q17 -29 19 -14 Z" fill="${u}" ${trazo(1.8)}/>` +
    `<path d="M-16.5 -19 Q0 -16 16.5 -19" fill="none" stroke="${C.mostaza}" stroke-width="1.8"/>` +
    `<ellipse cx="0" cy="-14" rx="19" ry="4.5" fill="${C.crema}" ${trazo(1.6)}/>` +
    `<circle cx="0" cy="-12.5" r="4.2" fill="#E8E2D0" ${trazo(1.3)}/>` +
    `<ellipse cx="-9" cy="-23" rx="2.2" ry="3.4" fill="#fff" opacity="0.5"/>`;
  const halo = `<radialGradient id="luzDeng"><stop offset="0" stop-color="#FFEFA8" stop-opacity="0.9"/><stop offset="0.45" stop-color="#FFE38A" stop-opacity="0.4"/><stop offset="1" stop-color="#FFE38A" stop-opacity="0"/></radialGradient>`;
  const luz = `<ellipse cx="0" cy="-11" rx="27" ry="16.5" fill="url(#luzDeng)"/><circle cx="0" cy="-12.5" r="4.2" fill="#FFF6C9" ${trazo(1.3)}/><circle cx="-1.2" cy="-13.6" r="1.4" fill="#fff"/>`;
  capas("deng", { lampara: { defs: [g], cuerpo: lamparaSvg }, luz: { defs: [halo], cuerpo: luz } });
}

/**
 * 窗户: ventana en la pared izquierda (se dibuja en el plano v = 0 y se espeja; el apoyo es el centro del borde de abajo).
 * `marco` = madera, cielo y repisa; `vidrio` = las dos hojas cerradas; `abierta` = las hojas giradas 90° hacia la cocina.
 */
function ventana() {
  const a = 0.64, m = 0.78, z0 = 0.14, z1 = 1.95, zt = 2.09, dv = 0.012;
  const [gC, uC] = degradado("#E4DDF3", "#D3C8EA", true);
  const enPared = (du: number, dz: number, s: string) => {
    const p = iso(du, dv, dz);
    return `<g transform="translate(${f(p.x)} ${f(p.y)}) skewY(26.57)">${s}</g>`;
  };
  const nube = (du: number, dz: number) =>
    enPared(du, dz, `<g fill="#FFFFFF" opacity="0.9"><ellipse cx="0" cy="0" rx="9" ry="4"/><ellipse cx="6" cy="-2.5" rx="6" ry="4"/><ellipse cx="-5" cy="-1.5" rx="5" ry="3"/></g>`);
  const arbusto = (du: number, r: number) => enPared(du, z0, `<ellipse cx="0" cy="${f(-r * 0.6)}" rx="${r}" ry="${f(r * 0.75)}" fill="${G.matcha}"/>`);
  const vano = (fill: string, g: number, d = 0.008) => caraR([[-a, d, z0], [a, d, z0], [a, d, z1], [-a, d, z1]], fill, g);
  const marco =
    caraR([[-m, 0.004, 0], [m, 0.004, 0], [m, 0.004, zt], [-m, 0.004, zt]], GRANJA.madera.i, 2) +
    vano(uC, 0) + nube(-0.25, 1.55) + nube(0.35, 1.2) + arbusto(-0.4, 7) + arbusto(0.1, 9) + arbusto(0.5, 6) + vano("none", 1.6, 0.009) +
    cajaR(-m - 0.12, m + 0.12, 0, 0.22, -0.1, 0, GRANJA.madera, 1.6);
  const hojaCerrada = (u0: number, u1: number) =>
    caraR([[u0, dv, z0], [u1, dv, z0], [u1, dv, z1], [u0, dv, z1]], "rgba(210,236,244,0.55)", 1.4) +
    caraR([[u0 + 0.06, dv, z0 + 0.08], [u1 - 0.06, dv, z0 + 0.08], [u1 - 0.06, dv, z1 - 0.08], [u0 + 0.06, dv, z1 - 0.08]], "none", 3, `stroke="${GRANJA.madera.d}"`);
  const brillo = (du: number) => segR([du, dv, 1.55], [du + 0.18, dv, 1.15], "#fff", 2.2, 'opacity="0.9"');
  const zm = (z0 + z1) / 2;
  const vidrio =
    hojaCerrada(-a, 0) + hojaCerrada(0, a) +
    segR([0, dv, z0], [0, dv, z1], GRANJA.madera.d, 3.4) + segR([-a, dv, zm], [a, dv, zm], GRANJA.madera.d, 2.6) +
    brillo(-0.5) + brillo(0.12);
  const cenefa = (() => {
      const n = 5; let d = ""; const q = (du: number, dz: number) => { const p = iso(du, 0.02, dz); return `${f(p.x)} ${f(p.y)}`; };
      d = `M${q(-a, z1)} L${q(-a, z1 - 0.34)}`;
      for (let i = 0; i < n; i++) { const w = (2 * a) / n; d += ` Q${q(-a + (i + 0.5) * w, z1 - 0.56)} ${q(-a + (i + 1) * w, z1 - 0.34)}`; }
      d += ` L${q(a, z1)} Z`;
      return `<path d="${d}" fill="${G.papel}" ${trazo(1.4)}/><path d="${d}" fill="url(#granja-cuadrille)"/>`;
    })();
  // hojas abiertas: giran sobre las bisagras de los costados hacia la cocina (plano u = constante)
  const hojaAbierta = (u: number) =>
    caraR([[u, 0, z0], [u, a, z0], [u, a, z1], [u, 0, z1]], "rgba(210,236,244,0.6)", 1.6) +
    caraR([[u, 0.06, z0 + 0.08], [u, a - 0.06, z0 + 0.08], [u, a - 0.06, z1 - 0.08], [u, 0.06, z1 - 0.08]], "none", 3, `stroke="${GRANJA.madera.d}"`);
  const abierta = hojaAbierta(-a) + hojaAbierta(a);
  // pájaro posado en la repisa (la animación lo hace entrar volando)
  const p = iso(0.2, 0.11, 0);
  const pajaro =
    `<g transform="translate(${f(p.x)} ${f(p.y)})">` +
    `<path d="M-7 -4 L-13 -7 L-12 -2 Z" fill="#5E94C2" ${trazo(1.1)}/>` +
    `<ellipse cx="-1" cy="-5" rx="7" ry="5" fill="#7DB3D9" ${trazo(1.3)}/>` +
    `<ellipse cx="0" cy="-3" rx="3.5" ry="2" fill="#F6E8CF" stroke="none"/>` +
    `<path d="M-5 -6 Q-1 -9 3 -5 Q-1 -3 -5 -6 Z" fill="#5E94C2" ${trazo(0.9)}/>` +
    `<circle cx="5" cy="-10" r="4" fill="#7DB3D9" ${trazo(1.3)}/>` +
    `<path d="M8.6 -10.8 L12 -9.6 L8.6 -8.6 Z" fill="${C.mostaza}" ${trazo(0.8)}/>` +
    `<circle cx="6" cy="-11" r="0.9" fill="${T}"/>` +
    `<path d="M-1 0 L-1 2 M2 0 L2 2" stroke="${T}" stroke-width="1" stroke-linecap="round"/></g>`;
  const tela = defsGranja().filter((d) => d.includes("granja-cuadrille"));
  capas("chuanghu", {
    marco: { defs: [gC], cuerpo: espejoObj(marco) },
    vidrio: { defs: tela, cuerpo: espejoObj(vidrio + cenefa) },
    abierta: { defs: tela, cuerpo: espejoObj(cenefa + abierta) },
    pajaro: { cuerpo: espejoObj(pajaro) },
  });
}

/** 垃圾桶: tarro con pedal; la `tapa` va aparte porque se levanta. */
function basurero() {
  const [g, u] = degradado(C.salvia.a, C.salvia.d);
  const tarro =
    `${sombraObj(17)}<path d="M-15 -34 L-13 -1 A13 6.5 0 0 0 13 -1 L15 -34 Z" fill="${u}" ${trazo(1.8)}/>` +
    `<path d="M-14.6 -27 A14.6 7 0 0 0 14.6 -27" fill="none" stroke="${C.salvia.linea}" stroke-width="1.6"/>` +
    `<path d="M-13.4 -8 A13.4 6.5 0 0 0 13.4 -8" fill="none" stroke="${C.salvia.linea}" stroke-width="1.6"/>` +
    `<ellipse cx="0" cy="-34" rx="15" ry="7" fill="${C.salvia.linea}" ${trazo(1.6)}/>` +
    `<rect x="-6" y="2" width="12" height="4" rx="2" fill="${C.aceroOsc}" ${trazo(1.2)}/>` +
    `<ellipse cx="-8" cy="-20" rx="2.4" ry="6" fill="#fff" opacity="0.4"/>`;
  const tapa =
    `<path d="M-16.5 -34 Q-16 -43 0 -43 Q16 -43 16.5 -34 A16.5 7 0 0 1 -16.5 -34 Z" fill="${C.salvia.i}" ${trazo(1.8)}/>` +
    `<path d="M-16.3 -34 A16.3 6.8 0 0 0 16.3 -34" fill="none" stroke="${C.salvia.linea}" stroke-width="1.4"/>` +
    `<ellipse cx="0" cy="-43" rx="4.5" ry="2" fill="${C.oro}" ${trazo(1.2)}/>` +
    `<path d="M-9 -39 Q-5 -41.5 0 -41.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>`;
  capas("lajitong", { tarro: { defs: [g], cuerpo: tarro }, tapa: { cuerpo: tapa } });
}

/** 椅子: silla de madera con cojín; el respaldo da a la derecha (u+), así se lee de perfil. */
function silla() {
  const s = 0.36, l = 0.09, zs = 0.66;
  const pata = (u: number, v: number) => cajaR(u, u + l, v, v + l, 0, zs, GRANJA.madera, 1.3);
  const respaldo =
    cajaR(s - l, s, -s, -s + l, zs + 0.1, 1.25, GRANJA.madera, 1.3) +
    cajaR(s - l, s, s - l, s, zs + 0.1, 1.25, GRANJA.madera, 1.3) +
    cajaR(s - l, s, -s, s, 0.9, 0.98, GRANJA.madera, 1.3) +
    cajaR(s - l, s, -s, s, 1.07, 1.25, GRANJA.madera, 1.4);
  const sillaSvg =
    sombraObj(24) +
    pata(-s, -s) + pata(s - l, -s) + pata(-s, s - l) + pata(s - l, s - l) +
    cajaR(-s, s, -s, s, zs, zs + 0.1, GRANJA.madera, 1.5) +
    cajaR(-s + 0.05, s - 0.12, -s + 0.05, s - 0.05, zs + 0.1, zs + 0.17, GRANJA.cuero, 1.3) +
    caraR([[-s + 0.11, -s + 0.11, zs + 0.172], [s - 0.18, -s + 0.11, zs + 0.172], [s - 0.18, s - 0.11, zs + 0.172], [-s + 0.11, s - 0.11, zs + 0.172]], "none", 1, `stroke="${G.papel}" stroke-dasharray="2 2"`) +
    respaldo;
  capas("yizi", { silla: { cuerpo: sillaSvg } });
}

/** 桌子: solo una zona de toque sobre la mesa (la mesa ya está dibujada en el cuarto). No se ve nada. */
function zona() {
  capas("zhuozi", { zona: { cuerpo: `<ellipse cx="0" cy="0" rx="1" ry="1" fill="none" stroke="none"/>` } });
}

/** 手机: teléfono parado con la pantalla hacia la cocina (espejado: el refri está en la pared derecha) y el botón verde de llamar. */
function telefono() {
  const tel =
    `<ellipse cx="0" cy="3" rx="11" ry="3.5" fill="rgba(90,55,30,0.18)"/>` +
    `<g transform="skewY(-26.57)">` +
    `<rect x="-6" y="-22" width="16" height="25" rx="3.2" fill="${C.negroOsc}" ${trazo(1.4)}/>` +
    `<rect x="-8" y="-21" width="16" height="25" rx="3.2" fill="${C.negro}" ${trazo(1.6)}/>` +
    `<rect x="-6" y="-18" width="12" height="17.5" rx="1.4" fill="#BFE3F0" stroke="none"/>` +
    `<path d="M-6 -18 L1 -18 L-6 -9 Z" fill="#fff" opacity="0.45"/>` +
    `<circle cx="0" cy="-7" r="3.4" fill="${C.hoja}" ${trazo(1)}/>` +
    `<path d="M-1.6 -8.4 q0 3 3.2 3.2" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>` +
    `<circle cx="0" cy="-19.6" r="0.7" fill="#8A8480"/>` +
    `<path d="M-2.5 1.8 L2.5 1.8" stroke="#8A8480" stroke-width="1" stroke-linecap="round"/>` +
    `</g>`;
  capas("shouji", { telefono: { cuerpo: espejoObj(tel) } });
}

/**
 * 猫: gato naranjo atigrado. `cola` = lo que asoma desde el escondite; `gato` = entero, sentado de frente.
 * Los dos se dibujan alrededor del apoyo: la casa los lleva a cada escondite con `llevarA`.
 */
function gato() {
  const N = { c: "#F2A65A", o: "#D9803A", l: "#FFE3C2", rosa: "#F4B6B0" };
  const rayada = (d: string, g: number) =>
    `<path d="${d}" fill="none" stroke="${T}" stroke-width="${g + 3}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${N.c}" stroke-width="${g}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${N.o}" stroke-width="${g}" stroke-dasharray="2 4.5"/>`;
  const cola = rayada("M0 2 C-2 -8 8 -12 6 -20 C5 -26 -1 -27 -2 -23", 5);
  const gatoSvg =
    sombraObj(16) +
    rayada("M11 -3 Q25 -2 23 -13 Q22 -19 17 -18", 4.4) +
    `<path d="M-14 0 C-17 -10 -12 -20 0 -21 C12 -20 17 -10 14 0 Q0 3.5 -14 0 Z" fill="${N.c}" ${trazo(1.8)}/>` +
    `<path d="M-13 -10 q3 1 5 0 M13 -10 q-3 1 -5 0 M-14 -5 q3 1 5 0 M14 -5 q-3 1 -5 0" fill="none" stroke="${N.o}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<ellipse cx="0" cy="-9" rx="6.5" ry="8" fill="${N.l}" stroke="none"/>` +
    `<ellipse cx="-5" cy="-1" rx="4" ry="2.6" fill="${N.l}" ${trazo(1.2)}/><ellipse cx="5" cy="-1" rx="4" ry="2.6" fill="${N.l}" ${trazo(1.2)}/>` +
    `<path d="M-11 -30 L-10 -41 L-2.5 -35.5 Z" fill="${N.c}" ${trazo(1.6)}/><path d="M11 -30 L10 -41 L2.5 -35.5 Z" fill="${N.c}" ${trazo(1.6)}/>` +
    `<path d="M-9.5 -32 L-9.2 -38 L-5 -35 Z" fill="${N.rosa}" stroke="none"/><path d="M9.5 -32 L9.2 -38 L5 -35 Z" fill="${N.rosa}" stroke="none"/>` +
    `<ellipse cx="0" cy="-27" rx="12.5" ry="10.5" fill="${N.c}" ${trazo(1.8)}/>` +
    `<path d="M-3 -36.5 l0.6 3.5 M0 -37.2 l0 4 M3 -36.5 l-0.6 3.5" fill="none" stroke="${N.o}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<ellipse cx="0" cy="-22.5" rx="6.5" ry="4" fill="${N.l}" stroke="none"/>` +
    `<ellipse cx="-5" cy="-27.5" rx="1.8" ry="2.4" fill="${T}"/><ellipse cx="5" cy="-27.5" rx="1.8" ry="2.4" fill="${T}"/>` +
    `<circle cx="-4.4" cy="-28.4" r="0.7" fill="#fff"/><circle cx="5.6" cy="-28.4" r="0.7" fill="#fff"/>` +
    `<ellipse cx="-8.5" cy="-23" rx="2.4" ry="1.4" fill="${N.rosa}" opacity="0.7"/><ellipse cx="8.5" cy="-23" rx="2.4" ry="1.4" fill="${N.rosa}" opacity="0.7"/>` +
    `<path d="M-1.4 -24.6 L1.4 -24.6 L0 -23 Z" fill="${N.rosa}" ${trazo(0.8)}/>` +
    `<path d="M-2.6 -21.6 q1.3 1.4 2.6 0 q1.3 1.4 2.6 0" fill="none" stroke="${T}" stroke-width="0.9" stroke-linecap="round"/>` +
    `<path d="M-9 -23.5 L-16 -25 M-9 -22 L-16 -21 M9 -23.5 L16 -25 M9 -22 L16 -21" stroke="${T}" stroke-width="0.7" stroke-linecap="round"/>`;
  capas("mao", { cola: { cuerpo: cola }, gato: { cuerpo: gatoSvg } });
}

// =====================================================================================
// COMIDA DEL REFRI: de frente (no isométrica), en un cuadro cuadrado. Mismas formas y colores que las frutas
// del video (../video/src/Frutas.tsx, solo como referencia), sin filtro de crayón, como el resto de la cocina.
// =====================================================================================
type Pieza = { d: string; color: string; sombra?: string; rayas?: string[]; contorno?: number };
type Comida = {
  cuerpo: string; color: string; sombra: string; rayas: string[]; brillo: string[];
  trama?: string[]; piezas?: Pieza[]; sinContorno?: boolean; atras?: string; extras?: string;
};
const VISTA_COMIDA: [number, number, number, number] = [30, 25, 350, 350];
const circ = (cx: number, cy: number, r: number) => `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const elip = (cx: number, cy: number, rx: number, ry: number) => `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${2 * rx} 0 a ${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;
const huevo = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${cx} ${cy - ry} C ${cx + rx * 0.75} ${cy - ry}, ${cx + rx} ${cy - ry * 0.1}, ${cx + rx} ${cy + ry * 0.3} C ${cx + rx} ${cy + ry * 0.85}, ${cx + rx * 0.55} ${cy + ry}, ${cx} ${cy + ry} C ${cx - rx * 0.55} ${cy + ry}, ${cx - rx} ${cy + ry * 0.85}, ${cx - rx} ${cy + ry * 0.3} C ${cx - rx} ${cy - ry * 0.1}, ${cx - rx * 0.75} ${cy - ry}, ${cx} ${cy - ry} Z`;
const raya = (d: string, color: string, g: number, op: number) =>
  `<path d="${d}" stroke="${color}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="${op}"/>`;

function comida(id: string, c: Comida) {
  const defs = [`<clipPath id="r"><path d="${c.cuerpo}"/></clipPath>`, ...(c.piezas ?? []).map((p, i) => `<clipPath id="r${i}"><path d="${p.d}"/></clipPath>`)];
  const out = [
    c.atras ?? "",
    `<path d="${c.cuerpo}" fill="${c.color}"/>`,
    `<g clip-path="url(#r)">${c.rayas.map((r) => raya(r, c.sombra, 22, 0.55)).join("")}${c.brillo.map((b) => raya(b, "#FFF6E6", 13, 0.75)).join("")}${(c.trama ?? []).map((t) => raya(t, c.sombra, 5, 0.8)).join("")}</g>`,
    ...(c.piezas ?? []).map((p, i) =>
      `<path d="${p.d}" fill="${p.color}"/>` +
      (p.rayas && p.sombra ? `<g clip-path="url(#r${i})">${p.rayas.map((r) => raya(r, p.sombra!, 16, 0.55)).join("")}</g>` : "") +
      (p.contorno ? `<path d="${p.d}" fill="none" stroke="${T}" stroke-width="${p.contorno}" stroke-linejoin="round"/>` : ""),
    ),
    c.extras ?? "",
    c.sinContorno ? "" : `<path d="${c.cuerpo}" fill="none" stroke="${T}" stroke-width="9" stroke-linejoin="round"/>`,
  ];
  archivo(`refri_${id}`, VISTA_COMIDA, 512, defs, out.join(""));
}

function comidaRefri() {
  const HOJA = { color: "#8DB561", sombra: "#5E8C3A" }, TALLO = "#7A4B2A";
  const hojas = (ds: string[], color = "#6FA84A") =>
    `<g fill="${color}" stroke="${T}" stroke-width="6" stroke-linejoin="round">${ds.map((d) => `<path d="${d}"/>`).join("")}</g>`;
  comida("pingguo", {
    cuerpo: "M200 122 C 168 94, 96 98, 76 162 C 56 228, 88 318, 142 344 C 166 356, 186 346, 200 338 C 214 346, 234 356, 258 344 C 312 318, 344 228, 324 162 C 304 98, 232 94, 200 122 Z",
    color: "#D9574A", sombra: "#A8392F",
    rayas: ["M300 170 C 322 230, 300 300, 250 332", "M280 150 C 305 215, 290 290, 240 325", "M160 330 C 190 338, 215 336, 240 328"],
    brillo: ["M118 180 C 110 205, 112 230, 124 252", "M140 150 C 150 140, 162 136, 172 136"],
    extras: `<path d="M200 128 C 198 100, 204 82, 216 62" stroke="${TALLO}" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M212 92 C 230 60, 276 54, 298 68 C 282 96, 246 108, 212 92 Z" fill="${HOJA.color}" stroke="${T}" stroke-width="6" stroke-linejoin="round"/><path d="M218 90 C 245 80, 268 74, 290 70" stroke="${HOJA.sombra}" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  });
  comida("xiangjiao", {
    cuerpo: "M64 232 C 108 322, 264 334, 332 236 C 356 202, 362 166, 352 130 L 330 124 C 324 160, 298 192, 248 208 C 188 228, 122 218, 86 196 C 66 186, 54 212, 64 232 Z",
    color: "#F0C04A", sombra: "#C9932E",
    rayas: ["M84 250 C 160 306, 268 300, 330 222", "M120 282 C 180 306, 260 300, 312 260"],
    brillo: ["M106 214 C 168 236, 240 228, 296 196"],
    extras: `<path d="M330 128 L 334 100 L 356 104 L 352 134 Z" fill="${TALLO}" stroke="${T}" stroke-width="5" stroke-linejoin="round"/><circle cx="66" cy="222" r="10" fill="${TALLO}"/>`,
  });
  const PEPAS = [[118, 190, -40], [158, 182, -20], [216, 194, 6], [268, 185, 26], [288, 204, 38], [140, 228, -30], [186, 234, -8], [246, 222, 18], [210, 248, 2]];
  comida("xigua", {
    cuerpo: "M54 150 A 150 150 0 0 0 354 150 Z", color: "#6E9F4F", sombra: "#4D7A36",
    rayas: ["M70 190 C 100 260, 160 296, 204 300", "M338 190 C 308 260, 248 296, 204 300"], brillo: [],
    piezas: [
      { d: "M72 150 A 132 132 0 0 0 336 150 Z", color: "#EDE6C2" },
      { d: "M86 150 A 118 118 0 0 0 322 150 Z", color: "#E2574E", sombra: "#C23E37", rayas: ["M110 168 C 140 230, 200 262, 270 236"] },
    ],
    extras:
      PEPAS.map(([x, y, g]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="10" fill="#3B2418" transform="rotate(${g} ${x} ${y})"/>`).join("") +
      `<path d="M120 165 C 160 170, 230 170, 290 164" stroke="#FFF6E6" stroke-width="9" stroke-linecap="round" fill="none" opacity="0.6"/>`,
  });
  const PEPITAS = [[150, 170], [205, 160], [260, 170], [120, 215], [178, 215], [234, 215], [290, 215], [150, 262], [205, 262], [260, 262], [178, 308], [232, 308]];
  comida("caomei", {
    cuerpo: "M205 124 C 150 96, 84 124, 84 190 C 84 262, 150 340, 205 362 C 260 340, 326 262, 326 190 C 326 124, 260 96, 205 124 Z",
    color: "#DE4A42", sombra: "#A62E28",
    rayas: ["M304 178 C 312 240, 270 310, 226 344", "M284 160 C 296 230, 256 300, 214 340"],
    brillo: ["M112 176 C 110 200, 118 226, 132 246"],
    extras:
      PEPITAS.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="10" fill="#F8DB7A" stroke="${T}" stroke-width="3"/>`).join("") +
      hojas(["M205 128 C 170 92, 124 92, 92 112 C 112 142, 166 156, 205 128 Z", "M205 128 C 240 92, 286 92, 318 112 C 298 142, 244 156, 205 128 Z", "M205 128 C 188 96, 196 66, 205 52 C 214 66, 222 96, 205 128 Z"], HOJA.color),
  });
  const ESTRIAS = [0.18, 0.32, 0.46, 0.6, 0.74].map((t, i) => {
    const cx = 290 - 180 * t, cy = 158 + 175 * t, L = 24 * (1 - t) + 8, lado = i % 2 ? 0.2 : -0.2;
    return `M ${f(cx - 0.707 * L * (0.5 - lado))} ${f(cy - 0.707 * L * (0.5 - lado))} L ${f(cx + 0.707 * L * (0.5 + lado))} ${f(cy + 0.707 * L * (0.5 + lado))}`;
  });
  comida("huluobo", {
    cuerpo: "M246 118 C 268 96, 318 110, 326 150 C 330 168, 322 178, 310 190 C 250 250, 160 320, 92 354 C 82 358, 76 350, 82 342 C 130 284, 200 182, 246 118 Z",
    color: "#F08A2E", sombra: "#C9651E",
    rayas: ["M312 182 C 260 236, 190 296, 120 338"], brillo: ["M246 136 C 220 170, 196 206, 172 240"], trama: ESTRIAS,
    atras: hojas(["M282 124 C 270 90, 262 64, 270 34 C 290 62, 296 94, 292 122 Z", "M286 126 C 256 104, 238 82, 232 52 C 260 70, 280 96, 292 122 Z", "M294 128 C 306 92, 328 66, 356 52 C 346 86, 322 112, 300 132 Z", "M302 138 C 330 122, 354 118, 370 122 C 352 142, 326 148, 304 146 Z"]),
  });
  comida("xihongshi", {
    cuerpo: "M205 135 C 245 118, 330 130, 342 210 C 352 290, 290 348, 205 348 C 120 348, 58 290, 68 210 C 80 130, 165 118, 205 135 Z",
    color: "#E0473C", sombra: "#B0302A",
    rayas: ["M322 200 C 334 260, 302 320, 252 340"], brillo: ["M108 200 C 106 228, 114 256, 128 276", "M140 162 C 152 152, 168 148, 180 148"],
    extras:
      `<path d="M206 140 C 206 120, 212 104, 222 92" stroke="${TALLO}" stroke-width="10" stroke-linecap="round" fill="none"/>` +
      hojas(["M205 140 C 190 128, 165 122, 140 126 C 160 140, 182 148, 205 146 Z", "M205 140 C 220 128, 245 122, 270 126 C 250 140, 228 148, 205 146 Z", "M205 142 C 196 152, 182 168, 172 180 C 192 176, 206 162, 210 146 Z", "M205 142 C 214 152, 228 168, 238 180 C 218 176, 204 162, 200 146 Z"]),
  });
  const OJOS = [[150, 190], [250, 170], [290, 250], [190, 280], [120, 260], [230, 225]];
  comida("tudou", {
    cuerpo: "M110 190 C 120 130, 200 112, 260 128 C 330 146, 350 210, 330 266 C 312 318, 250 344, 186 336 C 116 328, 70 290, 82 240 C 88 218, 104 206, 110 190 Z",
    color: "#D6AE6C", sombra: "#A87C40",
    rayas: ["M318 220 C 324 270, 290 316, 230 330"], brillo: ["M122 200 C 130 172, 160 150, 196 142"],
    trama: OJOS.map(([x, y]) => `M ${x - 8} ${y} C ${x - 3} ${y - 6}, ${x + 3} ${y - 6}, ${x + 8} ${y}`),
    extras: OJOS.map(([x, y]) => `<circle cx="${x + 14}" cy="${y + 12}" r="3" fill="#A87C40" opacity="0.7"/>`).join(""),
  });
  const RAMILLETES = [[205, 118, 48], [150, 145, 48], [260, 145, 48], [104, 192, 44], [306, 192, 44], [160, 208, 52], [250, 208, 52], [205, 198, 56]];
  const talloBrocoli = "M176 230 C 182 270, 178 310, 166 350 C 190 362, 222 362, 244 350 C 232 310, 228 270, 234 230 Z";
  comida("xilanhua", {
    cuerpo: talloBrocoli, color: "#A9CC6E", sombra: "#7FA34A", sinContorno: true, rayas: [], brillo: [],
    piezas: [
      { d: talloBrocoli, color: "#A9CC6E", sombra: "#7FA34A", rayas: ["M226 250 C 230 290, 232 320, 236 348"], contorno: 8 },
      ...RAMILLETES.map(([x, y, r]) => ({
        d: circ(x, y, r), color: "#5E9A3E", sombra: "#3F7428", contorno: 7,
        rayas: [`M ${f(x + r * 0.2)} ${f(y + r * 0.8)} C ${f(x + r * 0.7)} ${f(y + r * 0.5)}, ${f(x + r * 0.85)} ${f(y + r * 0.1)}, ${f(x + r * 0.8)} ${f(y - r * 0.3)}`],
      })),
    ],
    extras: RAMILLETES.map(([x, y, r]) =>
      `<circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.3)}" r="5" fill="#D3EAAE" opacity="0.85"/><circle cx="${f(x - r * 0.05)}" cy="${f(y - r * 0.45)}" r="4" fill="#D3EAAE" opacity="0.85"/><circle cx="${f(x - r * 0.5)}" cy="${f(y + r * 0.05)}" r="4" fill="#D3EAAE" opacity="0.85"/>`).join(""),
  });
  const SOMBRERO = "M62 208 C 62 112, 130 62, 205 62 C 280 62, 348 112, 348 208 A 143 32 0 0 1 62 208 Z";
  const PIE = "M150 226 Q 205 206 260 226 C 262 262, 272 296, 284 318 C 296 346, 276 360, 250 360 L 160 360 C 134 360, 114 346, 126 318 C 138 296, 148 262, 150 226 Z";
  const LAMINAS = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * 2 * Math.PI;
    return `M ${f(205 + 40 * Math.cos(a))} ${f(210 + 9 * Math.sin(a))} L ${f(205 + 140 * Math.cos(a))} ${f(208 + 31 * Math.sin(a))}`;
  });
  comida("mogu", {
    cuerpo: SOMBRERO, color: "#E6C89E", sombra: "#B88E5E", sinContorno: true, rayas: [], brillo: [],
    piezas: [
      { d: SOMBRERO, color: "#E6C89E", sombra: "#B88E5E", rayas: ["M318 130 C 338 160, 344 186, 340 206", "M296 106 C 322 136, 330 170, 326 204", "M90 190 C 120 204, 160 212, 205 212"], contorno: 8 },
      { d: elip(205, 208, 143, 32), color: "#E8BDA6", sombra: "#8E5E48", rayas: LAMINAS, contorno: 8 },
      { d: PIE, color: "#F6EAD5", sombra: "#CDB89A", rayas: ["M250 244 C 252 280, 264 314, 272 336"], contorno: 8 },
    ],
    extras: `<path d="M100 150 C 112 118, 142 96, 176 88" stroke="#FFFDF6" stroke-width="13" stroke-linecap="round" fill="none" opacity="0.85"/>`,
  });
  // 牛奶: caja de leche con techo de dos aguas, franja azul con una gota y manchas de vaca
  comida("niunai", {
    cuerpo: "M120 352 L 120 150 L 160 104 L 250 104 L 290 150 L 290 352 Z", color: "#FFFFFF", sombra: "#D9E2EA",
    rayas: ["M276 160 L 276 340", "M130 340 L 280 340"], brillo: [],
    piezas: [
      { d: "M120 236 L 290 236 L 290 300 L 120 300 Z", color: "#7DA5D8", sombra: "#5B86BE", rayas: ["M282 244 L 282 296"] },
      { d: "M160 104 L 250 104 L 290 150 L 120 150 Z", color: "#EEF3F7", contorno: 6 },
      { d: "M168 82 L 242 82 L 242 104 L 168 104 Z", color: "#FFFFFF", contorno: 6 },
    ],
    extras:
      `<path d="M150 178 q12 -8 22 2 q4 12 -10 14 q-14 -2 -12 -16 Z" fill="${C.negro}"/><path d="M232 196 q14 -6 20 6 q-2 12 -14 10 q-10 -4 -6 -16 Z" fill="${C.negro}"/><circle cx="262" cy="172" r="6" fill="${C.negro}"/>` +
      `<path d="M205 248 C 194 264, 190 272, 190 280 a 15 15 0 0 0 30 0 C 220 272, 216 264, 205 248 Z" fill="#FFFFFF" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`,
  });
  // 鸡蛋: dos huevos
  const h1 = huevo(158, 236, 66, 92), h2 = huevo(266, 262, 60, 82);
  comida("jidan", {
    cuerpo: h1, color: "#F6E6C8", sombra: "#D9C29A", sinContorno: true, rayas: [], brillo: [],
    piezas: [
      { d: h1, color: "#F6E6C8", sombra: "#D9C29A", rayas: ["M206 220 C 214 270, 196 310, 160 324"], contorno: 9 },
      { d: h2, color: "#E9C9A0", sombra: "#C9A06E", rayas: ["M310 250 C 316 296, 300 326, 268 338"], contorno: 9 },
    ],
    extras: `<path d="M118 190 C 120 168, 134 152, 150 146" stroke="#FFFDF6" stroke-width="12" stroke-linecap="round" fill="none" opacity="0.85"/><path d="M232 232 C 234 214, 246 200, 258 196" stroke="#FFF6E6" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.75"/>`,
  });
  // 面包: rebanada de pan de molde (corteza y miga)
  const MIGA = "M112 318 L 112 196 C 96 186, 98 138, 128 132 C 152 126, 178 136, 205 134 C 232 136, 258 126, 282 132 C 312 138, 314 186, 298 196 L 298 318 Q 205 330 112 318 Z";
  comida("mianbao", {
    cuerpo: "M90 332 L 90 192 C 66 180, 70 118, 120 110 C 150 102, 176 114, 205 112 C 234 114, 260 102, 290 110 C 340 118, 344 180, 320 192 L 320 332 Q 205 348 90 332 Z",
    color: "#D9954A", sombra: "#A8692E", rayas: ["M330 150 C 336 200, 320 260, 318 330"], brillo: [],
    piezas: [{ d: MIGA, color: "#FCEBC8", sombra: "#EBCB92", rayas: ["M290 200 C 292 250, 290 290, 286 312"] }],
    extras:
      [[150, 190], [230, 172], [184, 240], [258, 236], [150, 286], [220, 292], [268, 286]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="#E3C58E"/>`).join("") +
      `<path d="${MIGA}" fill="none" stroke="#C88A45" stroke-width="3"/>`,
  });
  // 水: jarro de vidrio con agua (para la receta: 米 + 水 + 胡萝卜)
  const ASA = "M290 150 C 366 146, 372 280, 300 292";
  comida("jarro", {
    cuerpo: "M92 96 L 126 120 C 112 196, 104 272, 114 340 Q 205 366 296 340 C 306 272, 300 196, 288 116 L 304 98 Q 198 108 92 96 Z",
    color: C.vidrio, sombra: C.vidrioOsc,
    rayas: ["M282 140 C 292 210, 294 280, 286 334"], brillo: ["M136 150 C 128 200, 126 250, 132 300"],
    piezas: [{
      d: "M112 196 Q 160 210 205 198 Q 250 186 298 198 C 302 256, 302 304, 294 338 Q 205 362 116 338 C 108 304, 106 256, 112 196 Z",
      color: "#7FC3E8", sombra: "#5AA7D4", rayas: ["M286 214 C 294 260, 292 304, 282 334", "M126 330 C 180 346, 240 346, 286 330"], contorno: 4,
    }],
    atras: `<path d="${ASA}" fill="none" stroke="${T}" stroke-width="36" stroke-linecap="round"/><path d="${ASA}" fill="none" stroke="${C.vidrio}" stroke-width="20" stroke-linecap="round"/>`,
    extras:
      `<path d="M120 200 Q 160 214 205 202 Q 250 190 292 202" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.8"/>` +
      [[160, 270, 7], [196, 300, 5], [240, 250, 6], [258, 310, 4]].map(([x, y, r]) => `<path d="${circ(x, y, r)}" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.85"/>`).join(""),
  });
  // 米: saco abierto con arroz crudo
  const GRANOS = [[170, 136, -20], [196, 124, 10], [222, 130, 30], [244, 146, -10], [186, 150, 40], [212, 148, -30], [160, 156, 15], [234, 160, 20], [204, 112, 0]];
  comida("mi", {
    cuerpo: "M110 352 C 86 300, 92 214, 132 164 L 278 164 C 318 214, 324 300, 300 352 Q 205 370 110 352 Z",
    color: "#E8D3A8", sombra: "#BFA06A",
    rayas: ["M296 210 C 312 260, 308 310, 290 344", "M120 340 C 170 352, 240 352, 290 340"], brillo: ["M132 210 C 120 250, 120 290, 128 320"],
    trama: ["M150 200 L 160 340", "M205 196 L 205 348", "M260 200 L 250 340"],
    extras:
      `<path d="M176 250 L 205 226 L 234 250 L 205 274 Z" fill="${C.rojo}" stroke="${T}" stroke-width="5" stroke-linejoin="round"/>` +
      `<path d="${elip(205, 164, 84, 24)}" fill="#F3E4C2" stroke="${T}" stroke-width="7"/>` +
      `<path d="M134 164 Q 148 108 205 102 Q 262 108 276 164 Q 205 182 134 164 Z" fill="#FFFDF6" stroke="${T}" stroke-width="7" stroke-linejoin="round"/>` +
      GRANOS.map(([x, y, g]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.6" fill="none" stroke="#D9CDB4" stroke-width="2.4" transform="rotate(${g} ${x} ${y})"/>`).join(""),
  });
}

/** Interior del refri de frente: estantes de vidrio y abajo el cajón de la fruta rotulado 水果 (único texto: hanzi). */
function interiorRefri() {
  const col = { a: "#D3E5C4", i: "#BBD5A8" };
  const [gF, uF] = degradado("#FBFDF8", "#E3EDDB", true);
  const out: string[] = [];
  // el cuerpo con sus esquinas redondas (sin cuadro de fondo: si no, las esquinas asoman detrás)
  out.push(`<rect x="14" y="14" width="972" height="972" rx="40" fill="${col.a}" ${trazo(8)}/>`);
  out.push(`<rect x="70" y="56" width="860" height="890" rx="26" fill="${uF}" ${trazo(7)}/>`);
  // luz de arriba
  out.push(`<rect x="300" y="70" width="400" height="26" rx="13" fill="#FFFBE6" ${trazo(4)}/>`);
  // estantes de vidrio sobre sus rieles
  for (const y of [280, 500, 700]) {
    out.push(`<rect x="72" y="${y - 6}" width="20" height="34" fill="${col.i}" stroke="none"/><rect x="908" y="${y - 6}" width="20" height="34" fill="${col.i}" stroke="none"/>`);
    out.push(`<rect x="76" y="${y}" width="848" height="22" rx="6" fill="rgba(206,232,240,0.9)" ${trazo(5)}/>`);
    out.push(`<path d="M96 ${y + 7} L904 ${y + 7}" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.9"/>`);
  }
  // cajón de la fruta: frente transparente, la fruta asoma detrás
  out.push(`<rect x="110" y="726" width="780" height="200" rx="24" fill="#E7EFE2" ${trazo(6)}/>`);
  for (const [x, r, c] of [[200, 46, "#D9574A"], [290, 40, "#F0C04A"], [700, 44, "#E2574E"], [790, 38, "#F08A2E"]] as const)
    out.push(`<circle cx="${x}" cy="${760 + r}" r="${r}" fill="${c}" ${trazo(5)}/>`);
  out.push(`<rect x="110" y="780" width="780" height="146" rx="24" fill="rgba(206,232,240,0.78)" ${trazo(6)}/>`);
  out.push(`<path d="M140 800 L 860 800" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.8"/>`);
  out.push(`<rect x="390" y="812" width="220" height="86" rx="16" fill="${C.crema}" ${trazo(5)}/>`);
  out.push(`<text x="500" y="857" font-family="'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif" font-size="56" font-weight="700" fill="${T}" text-anchor="middle" dominant-baseline="central">水果</text>`);
  // escarcha en las esquinas
  for (const [x, y] of [[100, 120], [128, 150], [880, 130], [858, 168], [104, 640], [890, 610]])
    out.push(`<path d="M${x - 9} ${y} L${x + 9} ${y} M${x} ${y - 9} L${x} ${y + 9} M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.9"/>`);
  archivo("refri_interior", [0, 0, 1000, 1000], 2000, [gF], out.join(""));
}

// =====================================================================================
// LA CASA ENTERA (abre la web): los cuatro cuartos en isometría 2×2, en public/arte/casa/
// =====================================================================================

/** La puerta de entrada del living (pared de adelante a la derecha, u = 10), con escalón, felpudo y camino. */
function puertaEntrada(): string {
  const { u, v0, v1, alto } = PUERTA_ENTRADA;
  const out: string[] = [];
  // camino de piedras hacia afuera (sobre el pasto, a la altura de la losa)
  for (const [du, dv] of [[2.2, 0.2], [3.4, 0.9], [4.6, 1.6], [5.8, 2.3]]) out.push(circulo(u + du, (v0 + v1) / 2 + dv, -LOSA, 0.42, "#E9DCC6", 1.4));
  // escalón y felpudo
  out.push(caja(u, u + 0.7, v0 - 0.2, v1 + 0.2, -LOSA, -0.05, { a: "#E3D3B8", i: "#CDB894", d: "#B9A27C" }, 1.6));
  out.push(rectZ(-0.049, u + 0.12, u + 0.62, v0 + 0.1, v1 - 0.1, C.terracota, 1.3));
  // marco y hoja (cerrada: así no tapa los muebles del living)
  out.push(rectU(u + 0.002, v0 - 0.18, v1 + 0.18, 0, alto + 0.25, C.madera.d, 1.8));
  out.push(rectU(u + 0.004, v0, v1, 0, alto, C.madera.i, 1.8));
  out.push(rectU(u + 0.006, v0 + 0.2, v1 - 0.2, alto * 0.55, alto - 0.3, C.vidrio, 1.4));
  out.push(rectU(u + 0.006, v0 + 0.2, v1 - 0.2, 0.3, alto * 0.45, C.madera.a, 1.3));
  out.push(circulo(u + 0.05, v0 + 0.22, alto * 0.5, 0.07, C.oro, 1.2));
  return out.join("");
}

/**
 * La casa: pasto, los cuatro cuartos de atrás hacia adelante y la puerta de entrada. Cada cuarto es su dibujo
 * achicado: living y cocina, los de este archivo; baño y dormitorio, los de su ficha de escenario (todavía no se
 * entra: se ven amueblados como adelanto).
 */
function casaEntera(cocina: Dibujo, sala: Dibujo, esc: Record<string, Dibujo>) {
  const defs = [...new Set([...cocina.defs, ...sala.defs, ...Object.values(esc).flatMap((e) => e.defs)])];
  const g = (c: Parameters<typeof transformCuarto>[0], cuerpo: string) => `<g data-cuarto="${c}" transform="${transformCuarto(c)}">${cuerpo}</g>`;
  const out: string[] = [];
  // pasto alrededor de la casa
  out.push(`<ellipse cx="500" cy="640" rx="490" ry="300" fill="#CFE3B4" ${trazo(2.4)}/>`);
  out.push(`<ellipse cx="500" cy="660" rx="430" ry="250" fill="#C2DAA4" stroke="none" opacity="0.7"/>`);
  // de atrás hacia adelante: dormitorio, cocina y baño (a la misma profundidad), living
  out.push(g("dormitorio", esc.dormitorio.cuerpo));
  out.push(g("cocina", cocina.cuerpo));
  out.push(g("bano", esc.bano.cuerpo));
  out.push(g("living", sala.cuerpo + puertaEntrada()));
  archivo("casa_entera", [0, 0, 1000, 1000], 2000, defs, out.join(""), SALIDA_CASA);
}

const cocina = cuarto();
manzana();
vaso();
bol();
plato();
palillos();
tetera();
olla();
const refriCerrado = refri();
zanahorias();
taza();
lampara();
ventana();
basurero();
silla();
zona();
telefono();
gato();
comidaRefri();
interiorRefri();
// el living va al final: así los degradados de la cocina conservan sus nombres
const sala = living();
mesaArriba();
// los escenarios escritos como ficha (baño, dormitorio), después del living por la misma razón
const escenarios = dibujarEscenarios();
// la cocina va con su refri: sin él quedaría un hueco en la pared derecha
casaEntera({ ...cocina, cuerpo: cocina.cuerpo + entintar(refriCerrado) + cocina.frente }, sala, escenarios);
