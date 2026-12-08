import Image from "next/image";
import { TEXTOS } from "./textos";
import styles from "./landing.module.css";

const T = TEXTOS.haras;

/** Una palabra con su pinyin y su español, como aparece en la casa. */
function Palabra({ zh, py, es }: { zh: string; py: string; es: string }) {
  return (
    <p className={styles.palabra}>
      <span className={styles.palabraZh} lang="zh-Hans">
        {zh}
      </span>
      <span className={styles.palabraPy} lang="zh-Latn-pinyin">
        {py}
      </span>
      <span className={styles.palabraEs}>{es}</span>
    </p>
  );
}

/**
 * "Lo que vas a hacer": una fila de ejercicios reales (un objeto de la casa, una frase del puzzle,
 * una palabra que se arma con piezas y una palabra gratis). En el celular se desliza de lado.
 */
export function LoQueHaras() {
  return (
    <section className={`${styles.bloque} ${styles.haras}`} aria-labelledby="haras-titulo">
      <h2 id="haras-titulo" className={styles.h2}>
        {T.titulo}
      </h2>
      <p className={styles.parrafo}>{T.bajada}</p>

      <ul className={styles.fila}>
        <li className={styles.ejercicio}>
          <div className={`${styles.muestra} ${styles.muestraObjeto}`}>
            <span className={styles.sofa}>
              <Image src="/arte/living/pieza_sofa.svg" alt="" width={1000} height={1000} unoptimized className={styles.sofaImg} />
            </span>
            <Palabra {...T.objeto} />
          </div>
          <p className={styles.accionEj}>{T.objeto.accion}</p>
        </li>

        <li className={styles.ejercicio}>
          <div className={styles.muestra}>
            <ol className={styles.fichas}>
              {T.frase.piezas.map((p) => (
                <li key={p.zh} className={styles.ficha}>
                  <span className={styles.fichaZh} lang="zh-Hans">
                    {p.zh}
                  </span>
                  <span className={styles.fichaPy} lang="zh-Latn-pinyin">
                    {p.py}
                  </span>
                  <span className={styles.fichaEs}>{p.es}</span>
                </li>
              ))}
            </ol>
            <p className={styles.resultadoEj}>{T.frase.es}</p>
          </div>
          <p className={styles.accionEj}>{T.frase.accion}</p>
        </li>

        <li className={styles.ejercicio}>
          <div className={styles.muestra}>
            <p className={styles.suma}>
              {T.suma.piezas.map((p, i) => (
                <span key={p.zh} className={styles.sumaParte}>
                  {i > 0 && (
                    <span className={styles.signo} aria-hidden="true">
                      +
                    </span>
                  )}
                  <span className={styles.ficha}>
                    <span className={styles.fichaZh} lang="zh-Hans">
                      {p.zh}
                    </span>
                    <span className={styles.fichaEs}>{p.es}</span>
                  </span>
                </span>
              ))}
            </p>
            <Palabra zh={T.suma.zh} py={T.suma.py} es={T.suma.es} />
          </div>
          <p className={styles.accionEj}>{T.suma.accion}</p>
        </li>

        <li className={styles.ejercicio}>
          <div className={`${styles.muestra} ${styles.muestraObjeto}`}>
            <span className={styles.taza}>
              <Image src="/arte/cocina/kafeibei_taza.svg" alt="" width={96} height={96} unoptimized className={styles.objeto} />
              <Image src="/arte/cocina/kafeibei_cafe.svg" alt="" width={96} height={96} unoptimized className={styles.objeto} />
            </span>
            <Palabra zh={T.gratis.zh} py={T.gratis.py} es={T.gratis.es} />
          </div>
          <p className={styles.accionEj}>
            {T.gratis.accion}
            <span className={styles.notaEj}>{T.gratis.nota}</span>
          </p>
        </li>
      </ul>
    </section>
  );
}
