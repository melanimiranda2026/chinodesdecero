import { useId } from "react";

/**
 * Los colores de la página (globals.css): la misma tinta y el mismo papel de la ventana de la casa. Las manchas son
 * del café de las manchas de la vaca (public/vaca/vaca_cuerpo.webp).
 */
const C = {
  tinta: "var(--tinta, #4a2a1c)",
  papel: "var(--papel, #fff6e6)",
  mancha: "#cc8d64",
} as const;

const r2 = (n: number) => +n.toFixed(2);

/**
 * Una mancha de vaca: una forma redondeada e irregular. `forma` estira o encoge el radio en puntos repartidos
 * alrededor, y la curva pasa suave por ellos (Catmull-Rom cerrada, pasada a Béziers cúbicas).
 */
function trazoMancha(x: number, y: number, r: number, forma: number[], giro = 0): string {
  const n = forma.length;
  const pts = forma.map((m, i) => {
    const g = giro + (i / n) * Math.PI * 2;
    return [x + r * m * Math.cos(g), y + r * m * Math.sin(g)];
  });
  const p = (i: number) => pts[(i + n) % n];
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${r2(c1[0])} ${r2(c1[1])} ${r2(c2[0])} ${r2(c2[1])} ${r2(p2[0])} ${r2(p2[1])}`;
  }
  return d + " Z";
}

/**
 * Las manchas, en el mismo lugar que en el dibujo de Krita (arte-krita/boton playv1.ora): pegadas al borde y
 * cortadas por él, como las de la vaca contra su contorno.
 */
const MANCHAS = [
  trazoMancha(23, 23, 15, [1, 0.85, 1.05, 0.9, 1.1, 0.8, 1]), // arriba a la izquierda
  trazoMancha(57, 15, 13, [1, 1.1, 0.85, 1, 0.9, 1.15, 0.95], 0.4), // arriba al centro
  trazoMancha(115, 36, 10, [1, 0.8, 1.1, 0.95, 1.05], 0.9), // derecha
  trazoMancha(13, 58, 9, [1, 1.15, 0.85, 1, 0.9], 0.2), // izquierda
  trazoMancha(20, 109, 16, [1, 0.9, 1.1, 0.85, 1.05, 0.95, 1.1], 1.1), // abajo a la izquierda
  trazoMancha(97, 108, 17, [1.1, 0.8, 1, 0.9, 1.15, 0.85, 1, 0.95], 0.3), // abajo a la derecha
];

/** El triángulo (apunta a la derecha), con las esquinas redondeadas por el trazo grueso. */
const TRIANGULO = "M50 38 L89 63 L47 89 Z";

/**
 * El botón Play redibujado en código a partir del dibujo de la dueña (128 × 128, arte-krita/boton playv1.ora):
 * cuadrado redondeado de papel con borde de tinta, manchas de vaca pegadas al borde y el triángulo redondeado al
 * centro, con su brillo. Trazo limpio y sin sombras.
 * Solo el dibujo: el botón (y su nombre accesible) lo pone quien lo usa.
 */
export function DibujoPlay({ className }: { className?: string }) {
  const dentro = `dentro-play-${useId().replace(/:/g, "")}`;
  return (
    <svg className={className} viewBox="0 0 128 128" aria-hidden="true" focusable="false" data-dibujo-play>
      <defs>
        <clipPath id={dentro}>
          <rect x="14" y="14" width="100" height="100" rx="18" />
        </clipPath>
      </defs>
      <rect x="14" y="14" width="100" height="100" rx="18" fill={C.papel} />
      <g clipPath={`url(#${dentro})`} fill={C.mancha} data-manchas>
        {MANCHAS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <rect x="14" y="14" width="100" height="100" rx="18" fill="none" stroke={C.tinta} strokeWidth="5" />
      <path d={TRIANGULO} fill={C.tinta} stroke={C.tinta} strokeWidth="11" strokeLinejoin="round" />
      {/* su brillo, a lo largo del lado de abajo: un punto y una raya */}
      <circle cx="79" cy="67" r="2" fill={C.papel} />
      <path d="M73 72 L56 83" fill="none" stroke={C.papel} strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
