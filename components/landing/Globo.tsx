"use client";

import { decir } from "@/components/casa/audio/voz";
import { AUDIOS_APROBADOS } from "./audios";
import type { Frase } from "./textos";
import styles from "./Globo.module.css";

/** Parlante dibujado (no emoji): mismo trazo que los demás íconos de la web. */
function Parlante() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
      </g>
    </svg>
  );
}

/**
 * Globo de diálogo de 小牛: chino, pinyin y español. La cola apunta abajo a la izquierda (hacia ella).
 * El botón para escuchar aparece solo si el audio de la frase está aprobado por un nativo.
 */
export function Globo({ frase }: { frase: Frase }) {
  const conAudio = AUDIOS_APROBADOS.has(frase.id);
  return (
    <div className={`${styles.globo} ${conAudio ? styles.conAudio : ""}`}>
      <p className={styles.zh} lang="zh-Hans">
        {frase.zh}
      </p>
      <p className={styles.py} lang="zh-Latn-pinyin">
        {frase.py}
      </p>
      <p className={styles.es}>{frase.es}</p>
      {conAudio && (
        <button
          type="button"
          className={styles.oir}
          aria-label="Escuchar"
          onClick={() => void decir([], { src: `/audio/landing/${frase.id}.mp3` })}
        >
          <Parlante />
        </button>
      )}
    </div>
  );
}
