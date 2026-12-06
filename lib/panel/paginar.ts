/**
 * ¿Hay que pedir otra página de eventos? Solo se termina cuando llega vacía: si Supabase
 * tiene un "Max rows" menor que el tamaño de página, una página corta no significa el final.
 */
export function hayMasPaginas(pagina: readonly unknown[] | null | undefined): boolean {
  return !!pagina && pagina.length > 0;
}
