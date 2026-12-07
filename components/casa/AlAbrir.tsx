"use client";

import { useEffect } from "react";
import { esDuena } from "@/components/casa/eventos";
import { guardarOrigen } from "@/components/casa/origen";

/**
 * Apenas se abre cualquier página: aplica `?yo=1` / `?yo=0` y guarda de dónde llegó la visita
 * (para que la casa lo conozca aunque la persona pase antes por la landing). No dibuja nada.
 */
export function AlAbrir() {
  useEffect(() => {
    esDuena();
    guardarOrigen(window.location.href, document.referrer);
  }, []);
  return null;
}
