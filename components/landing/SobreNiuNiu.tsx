import Image from "next/image";
import { Globo } from "./Globo";
import { TEXTOS } from "./textos";
import styles from "./landing.module.css";

const formato = new Intl.NumberFormat("es-CL");
const T = TEXTOS.sobreNiuNiu;

/** Sobre Niu Niu: 小牛 se presenta en chino (3 globos) junto al contador grande (oculto si es 0). */
export function SobreNiuNiu({ total }: { total: number }) {
  return (
    <section className={`${styles.bloque} ${styles.sobre}`} aria-labelledby="sobre-titulo">
      <div className={styles.sobreTexto}>
        <h2 id="sobre-titulo" className={styles.h2}>
          {T.titulo}
        </h2>
        <p className={styles.parrafo}>{T.texto}</p>
        {total > 0 && (
          <p className={styles.cuenta}>
            <strong>{formato.format(total)}</strong>
            <span>{T.contador}</span>
          </p>
        )}
      </div>
      <div className={styles.charla}>
        <ul className={styles.globos}>
          {TEXTOS.sobre.map((f) => (
            <li key={f.id}>
              <Globo frase={f} />
            </li>
          ))}
        </ul>
        <Image className={styles.vacaSobre} src="/vaca/vaca_sentada.webp" alt="" width={800} height={800} sizes="120px" />
      </div>
    </section>
  );
}
