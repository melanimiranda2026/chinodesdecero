/** Los colores de la página (globals.css): la misma tinta y el mismo papel de la ventana de la casa. */
const C = {
  tinta: "var(--tinta, #4a2a1c)",
  papel: "var(--papel, #fff6e6)",
} as const;

const r2 = (n: number) => +n.toFixed(2);

/**
 * Una gota de tinta del borde. Su brillo es un arco claro del lado que mira al centro del botón (como en el
 * dibujo: la luz viene de adentro).
 */
function Gota({ x, y, r }: { x: number; y: number; r: number }) {
  const haciaCentro = Math.atan2(64 - y, 64 - x);
  const a = r * 0.62;
  const punto = (g: number) => [r2(x + a * Math.cos(g)), r2(y + a * Math.sin(g))];
  const [x1, y1] = punto(haciaCentro - 0.95);
  const [x2, y2] = punto(haciaCentro + 0.95);
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={C.tinta} />
      <path d={`M${x1} ${y1} A${r2(a)} ${r2(a)} 0 0 1 ${x2} ${y2}`} fill="none" stroke={C.papel} strokeWidth={r2(Math.max(1.6, r * 0.22))} strokeLinecap="round" />
    </g>
  );
}

/** Las gotas del borde, en el mismo lugar que en el dibujo de Krita (arte-krita/boton playv1.ora). */
const GOTAS = [
  { x: 27, y: 21, r: 11 },
  { x: 54, y: 19, r: 14 },
  { x: 110, y: 31, r: 8 },
  { x: 20, y: 54, r: 7 },
  { x: 22, y: 106, r: 13 },
  { x: 80, y: 110, r: 8 },
  { x: 93, y: 104, r: 9 },
  { x: 104, y: 95, r: 9 },
  { x: 111, y: 84, r: 6 },
];

/** El triángulo (apunta a la derecha), con las esquinas redondeadas por el trazo grueso. */
const TRIANGULO = "M50 38 L89 63 L47 89 Z";

/**
 * El botón Play redibujado en código a partir del dibujo de la dueña (128 × 128, arte-krita/boton playv1.ora):
 * cuadrado redondeado de papel con borde de tinta, gotas de tinta con brillo en el borde y el triángulo redondeado
 * al centro, con su brillo. Trazo limpio y sin sombras: solo los dos colores de la página.
 * Solo el dibujo: el botón (y su nombre accesible) lo pone quien lo usa.
 */
export function DibujoPlay({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 128" aria-hidden="true" focusable="false" data-dibujo-play>
      <rect x="14" y="14" width="100" height="100" rx="18" fill={C.papel} stroke={C.tinta} strokeWidth="5" />
      {GOTAS.map((g) => (
        <Gota key={`${g.x}-${g.y}`} {...g} />
      ))}
      <path d={TRIANGULO} fill={C.tinta} stroke={C.tinta} strokeWidth="11" strokeLinejoin="round" />
      {/* su brillo, a lo largo del lado de abajo: un punto y una raya */}
      <circle cx="79" cy="67" r="2" fill={C.papel} />
      <path d="M73 72 L56 83" fill="none" stroke={C.papel} strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
