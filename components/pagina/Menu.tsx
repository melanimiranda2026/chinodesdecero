"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MENU, PORTADA } from "./contenido";
import styles from "./menu.module.css";

function Icono({ clave }: { clave: string }) {
  if (clave === "videos") {
    return (
      <svg className={styles.svg} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <rect x="1.5" y="2.5" width="13" height="11" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6.5 5.6v4.8l4-2.4z" fill="currentColor" />
      </svg>
    );
  }
  return <span className={styles.icono}>{clave === "inmersion" ? "浸" : "理"}</span>;
}

/** Menú fijo arriba. En ≤ 640 px los enlaces se esconden tras el botón ☰. */
export function Menu() {
  const [abierto, setAbierto] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  // Abierto: Escape cierra y devuelve el foco al ☰; tocar fuera del menú también cierra.
  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    const alTocar = (e: PointerEvent) => {
      if (nav.current && !nav.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("keydown", alTeclear);
    document.addEventListener("pointerdown", alTocar);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.removeEventListener("pointerdown", alTocar);
    };
  }, [abierto]);

  return (
    <nav ref={nav} className={styles.menu} aria-label={MENU.etiqueta}>
      <Link href="/" className={styles.marca} onClick={() => setAbierto(false)}>
        {/* sello de la marca: 牛 papel sobre bermellón (decorativo: el nombre ya lo dice) */}
        <span className={styles.sello} lang="zh-Hans" aria-hidden="true">
          牛
        </span>
        <span className={styles.marcaTexto}>{PORTADA.marca}</span>
      </Link>
      <button
        ref={boton}
        type="button"
        className={styles.hamburguesa}
        aria-label="Menú"
        aria-expanded={abierto}
        aria-controls="menu-enlaces"
        onClick={() => setAbierto((a) => !a)}
      >
        <span aria-hidden="true">☰</span>
      </button>
      <ul id="menu-enlaces" className={`${styles.enlaces} ${abierto ? styles.abierto : ""}`}>
        {MENU.enlaces.map((e) => (
          <li key={e.clave}>
            <Link href={e.href} className={styles.enlace} onClick={() => setAbierto(false)}>
              <Icono clave={e.clave} />
              <span>{e.texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
