import Link from "next/link";
import { TIKTOK, YOUTUBE } from "@/components/pagina/contenido";
import { Flecha } from "./Flecha";
import { TEXTOS } from "./textos";
import styles from "./landing.module.css";

const T = TEXTOS.videos;

/** Ícono dibujado de "se abre afuera" (no emoji). */
function Afuera() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Los videos: la puerta de entrada. TikTok y YouTube en otra pestaña, y la página /videos. */
export function Videos() {
  return (
    <section className={`${styles.bloque} ${styles.videos}`} aria-labelledby="videos-titulo">
      <h2 id="videos-titulo" className={styles.h2}>
        {T.titulo}
      </h2>
      <p className={styles.parrafo}>{T.texto}</p>
      <div className={styles.redes}>
        <a href={TIKTOK.url} target="_blank" rel="noopener noreferrer" className={styles.red}>
          TikTok
          <Afuera />
        </a>
        <a href={YOUTUBE.url} target="_blank" rel="noopener noreferrer" className={styles.red}>
          YouTube
          <Afuera />
        </a>
        <Link href="/videos" className={styles.todos}>
          {T.todos}
          <Flecha className={styles.flecha} />
        </Link>
      </div>
    </section>
  );
}
