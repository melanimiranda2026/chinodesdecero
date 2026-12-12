"use client";
import { useCallback, useRef } from "react";
import type { Silaba } from "@/lib/silabas";
import type { Accion } from "../cocina/acciones";
import { efectoYLuegoVoz } from "../audio/turnos";
import { useVivo } from "../useVivo";

/** El refri por fuera, de cerca: la casa lo espera (`esperarPuerta`) mientras sigue `ocupado`. */
export function usePuerta({ hablar, hablando }: {
  hablar: (s: Silaba[]) => Promise<boolean>;
  /** Frases en curso: el pop nunca suena encima del mandarín. */
  hablando: { readonly current: number };
}) {
  const [puerta, puertaRef, setPuerta] = useVivo(false);
  const resolver = useRef<((a: Accion | null) => void) | null>(null);

  const esperarPuerta = useCallback(
    () => new Promise<Accion | null>((res) => {
      resolver.current = res;
      setPuerta(true);
    }),
    [setPuerta],
  );
  /** 打开 (corre después, con la casa libre) o `null`: ✕ o la pestaña se ocultó. */
  const salirPuerta = useCallback((a: Accion | null) => {
    const r = resolver.current;
    resolver.current = null;
    setPuerta(false);
    r?.(a);
  }, [setPuerta]);

  const tocarPuerta = useCallback(async (frase: Silaba[]) => {
    if (!puertaRef.current) return;
    if (hablando.current === 0) await efectoYLuegoVoz("pop", () => hablar(frase), { juego: "cocina" });
    else await hablar(frase);
  }, [hablar, hablando, puertaRef]);

  return { puerta, esperarPuerta, salirPuerta, tocarPuerta };
}
