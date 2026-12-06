/** Fechas de calendario "AAAA-MM-DD" en hora local (sin horas ni zonas). */

export const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

const dos = (n: number) => String(n).padStart(2, "0");

/** El día de hoy en hora local, "AAAA-MM-DD". */
export const hoyLocal = (ahora: Date = new Date()): string =>
  `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;

/** Días UTC desde 1970 de una fecha "AAAA-MM-DD"; NaN si el formato o el día no existen. */
function dia(f: string): number {
  if (typeof f !== "string" || !FORMATO_FECHA.test(f)) return NaN;
  const [a, m, d] = f.split("-").map(Number);
  const t = new Date(Date.UTC(a, m - 1, d));
  if (t.getUTCFullYear() !== a || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return NaN;
  return t.getTime() / 86_400_000;
}

/** ¿Es "AAAA-MM-DD" y un día real del calendario? */
export const fechaValida = (f: unknown): f is string => typeof f === "string" && !Number.isNaN(dia(f));

/** Días de calendario de `desde` a `hasta` (negativo si `hasta` es anterior); NaN si alguna es inválida. */
export const diasEntre = (desde: string, hasta: string): number => dia(hasta) - dia(desde);
