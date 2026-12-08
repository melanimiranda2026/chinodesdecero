"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Flecha } from "./Flecha";
import { TEXTOS } from "./textos";
import styles from "./landing.module.css";

const T = TEXTOS.logica;

/**
 * Estado del ejemplo: "quieto" = ya desarmado, sin animación (servidor, sin JS, movimiento reducido);
 * "junto" = la palabra entera esperando entrar a la vista; "separado" = se desarmó.
 */
type Estado = "quieto" | "junto" | "separado";

/**
 * Lógica 理: bloque en papel con piezas en crema. El único movimiento de autor de la landing:
 * 西红柿 se separa en 西 · 红 · 柿 (oeste · rojo · kaki) al entrar a la vista. Quieto con prefers-reduced-motion.
 */
export function Logica() {
  const ref = useRef<HTMLElement>(null);
  const [estado, setEstado] = useState<Estado>("quieto");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    // Si ya está a la vista al cargar (ancla, recarga más abajo), se queda desarmado: nada salta.
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setEstado("junto");
    const io = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setEstado("separado");
          io.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className={`${styles.bloque} ${styles.logica}`} aria-labelledby="logica-titulo">
      <div className={styles.logicaTexto}>
        <h2 id="logica-titulo" className={styles.h2Modo}>
          <span className={styles.modoHanzi} lang="zh-Hans">
            {T.hanzi}
          </span>
          <span>{T.titulo}</span>
        </h2>
        <p className={styles.parrafo}>{T.texto}</p>
        <Link href="/logica" className={styles.pruebaBerm}>
          {T.boton}
          <Flecha className={styles.flecha} />
        </Link>
      </div>

      <figure ref={ref} className={styles.desarme} data-estado={estado}>
        <ol className={styles.desarmePiezas}>
          {T.piezas.map((p) => (
            <li key={p.zh} className={styles.desarmePieza}>
              <span className={styles.desarmeZh} lang="zh-Hans">
                {p.zh}
              </span>
              <span className={styles.desarmeEs}>{p.es}</span>
            </li>
          ))}
        </ol>
        <figcaption className={styles.desarmePie}>
          <span className={styles.desarmePy} lang="zh-Latn-pinyin">
            {T.py}
          </span>
          <span className={styles.desarmeLiteral}>“{T.literal}”</span>
          <strong className={styles.desarmeEsp}>
            <span className={styles.igual} aria-hidden="true">
              =
            </span>{" "}
            {T.es}
          </strong>
        </figcaption>
      </figure>
    </section>
  );
}
