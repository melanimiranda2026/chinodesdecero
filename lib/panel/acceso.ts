/**
 * ¿Puede este correo ver el panel? `lista` es PANEL_CORREOS: correos separados por coma.
 * Sin lista (o vacía) nadie entra. Se compara sin mayúsculas ni espacios.
 */
export function correoAutorizado(correo: string | null | undefined, lista: string | undefined): boolean {
  const buscado = correo?.trim().toLowerCase();
  if (!buscado || !lista) return false;
  return lista
    .split(",")
    .map((c) => c.trim().toLowerCase())
    .some((c) => c !== "" && c === buscado);
}
