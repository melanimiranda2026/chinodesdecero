import Link from "next/link";
import { Pie } from "@/components/pagina/Pie";
import { Flecha } from "./Flecha";
import { TEXTOS } from "./textos";
import styles from "./landing.module.css";

const T = TEXTOS.final;

/** Cierre: el mismo botón a la casa y, debajo, el formulario del correo (el Pie de siempre). */
export function Final() {
  return (
    <div className={styles.cierre}>
      <section className={styles.final} aria-labelledby="final-titulo">
        <h2 id="final-titulo" className={styles.h2}>
          {T.titulo}
        </h2>
        <p className={styles.parrafo}>{T.texto}</p>
        <Link href="/inmersion" className={styles.boton}>
          {T.boton}
          <Flecha className={styles.flecha} />
        </Link>
      </section>
      <Pie />
    </div>
  );
}
