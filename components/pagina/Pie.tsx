import { Correo } from "./Correo";
import { TIKTOK, YOUTUBE } from "./contenido";
import styles from "./pagina.module.css";

export function Pie() {
  return (
    <footer className={styles.pie} aria-labelledby="pie-titulo">
      <div className={styles.pieCaja}>
        <h2 id="pie-titulo" className={styles.pieTitulo}>
          Guarda tu avance
        </h2>
        <p className={styles.pieTexto}>
          Deja tu correo y sigue donde quedaste, en cualquier dispositivo. Si marcas la casilla, te avisamos cuando abran el
          dormitorio y el baño.
        </p>
        <Correo origen="pie" />
      </div>
      <p className={styles.firma}>
        chino con la vaca ·{" "}
        <a href={TIKTOK.url} target="_blank" rel="noopener noreferrer">
          TikTok
        </a>{" "}
        ·{" "}
        <a href={YOUTUBE.url} target="_blank" rel="noopener noreferrer">
          YouTube
        </a>
      </p>
    </footer>
  );
}
