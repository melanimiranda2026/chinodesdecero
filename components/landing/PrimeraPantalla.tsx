import Image from "next/image";
import Link from "next/link";
import { Globo } from "./Globo";
import { TEXTOS } from "./textos";
import styles from "./landing.module.css";

const formato = new Intl.NumberFormat("es-CL");
const T = TEXTOS.portada;

function Flecha() {
  return (
    <svg className={styles.flecha} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Primera pantalla de la landing (disposición A, cuaderno de caligrafía): titular en dos niveles sobre la
 * cuadrícula 田字格, la casa con 小牛 y su globo, un botón a la casa y el contador (oculto si es 0).
 * En un celular de 360 × 740 cabe entera y abajo se asoma la sección siguiente.
 */
export function PrimeraPantalla({ total }: { total: number }) {
  return (
    <section className={styles.primera} aria-labelledby="landing-titular">
      <div className={styles.texto}>
        <p className={styles.antes}>{T.antes}</p>
        <h1 id="landing-titular" className={styles.titular}>
          <span className={styles.linea}>
            {T.titular.antes} <em>{T.titular.enfasis}</em>
          </span>{" "}
          <span className={styles.linea}>{T.titular.despues}</span>
        </h1>
        <p className={styles.bajada}>
          {T.bajada.antes}{" "}
          <span lang="zh-Hans" className={styles.hanzi}>
            {T.bajada.nombre}
          </span>
          {T.bajada.despues}
        </p>
      </div>

      <div className={styles.escena}>
        <Image
          className={styles.casa}
          src="/arte/casa/casa_entera.svg"
          alt=""
          width={1000}
          height={1000}
          priority
          unoptimized
        />
        <Image
          className={styles.vaca}
          src="/vaca/vaca_sentada.webp"
          alt=""
          width={800}
          height={800}
          sizes="(min-width: 900px) 170px, 104px"
          priority
        />
        <div className={styles.globoSitio}>
          <Globo frase={T.globo} />
        </div>
      </div>

      <div className={styles.accion}>
        <Link href="/inmersion" className={styles.boton}>
          {T.boton}
          <Flecha />
        </Link>
        {total > 0 && (
          <p className={styles.gente}>
            <strong>{formato.format(total)}</strong> {T.contador}
          </p>
        )}
      </div>
    </section>
  );
}
