"use client";

import { useEffect } from "react";
import { esDuena } from "@/components/casa/eventos";

/** Aplica `?yo=1` / `?yo=0` apenas se abre cualquier página, sin esperar al primer evento. No dibuja nada. */
export function MarcaDuena() {
  useEffect(() => {
    esDuena();
  }, []);
  return null;
}
