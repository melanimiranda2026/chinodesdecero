import Image from "next/image";
import Link from "next/link";
import { Flecha } from "./Flecha";
import { TEXTOS } from "./textos";
import styles from "./landing.module.css";

const T = TEXTOS.inmersion;

/** Inmersión 浸: bloque grande en jade con texto papel, el living de la casa y "Pruébalo" a /inmersion. */
export function Inmersion() {
  return (
    <section className={`${styles.bloque} ${styles.inmersion}`} aria-labelledby="inmersion-titulo">
      <div className={styles.inmersionTexto}>
        <h2 id="inmersion-titulo" className={styles.h2Modo}>
          <span className={styles.modoHanzi} lang="zh-Hans">
            {T.hanzi}
          </span>
          <span>{T.titulo}</span>
        </h2>
        <p className={styles.parrafo}>{T.texto}</p>
        <p className={styles.ahora}>{T.ahora}</p>
        <Link href="/inmersion" className={styles.pruebaPapel}>
          {T.boton}
          <Flecha className={styles.flecha} />
        </Link>
      </div>
      <div className={styles.ventana}>
        <Image src="/arte/living/cuarto_living.svg" alt="El living de la casa" width={1000} height={1000} unoptimized />
      </div>
    </section>
  );
}
