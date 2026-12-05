import { Adorno } from "./Adorno";
import { TIKTOK, YOUTUBE } from "./contenido";
import styles from "./portada.module.css";

const formato = new Intl.NumberFormat("es-CL");

function IconoTikTok() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v2.6c-1.4.1-2.6-.3-3.9-1.1v5.6c0 3.6-2.6 5.9-5.8 5.9-3.1 0-5.6-2.3-5.6-5.4 0-3.4 2.9-5.9 6.5-5.3v2.8c-1.6-.4-3.5.4-3.5 2.4 0 1.5 1.2 2.6 2.7 2.6 1.6 0 2.8-1 2.8-3.1V3h2.9z"
      />
    </svg>
  );
}

function IconoYouTube() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="2" y="5" width="20" height="14" rx="4.5" fill="currentColor" />
      <path d="M10 9.2v5.6l4.8-2.8z" fill="var(--m-cacao)" />
    </svg>
  );
}

/**
 * El cartel de madera de la portada: la vaca, "1.234 personas están aprendiendo chino con la vaca" y los accesos a
 * TikTok y YouTube. Sin número (0), el cartel no se muestra.
 */
export function Aprendiendo({ total }: { total: number }) {
  if (!(total > 0)) return null;
  const una = total === 1;
  return (
    <section className={styles.cartel} aria-label="Comunidad" data-testid="aprendiendo">
      <Adorno dibujo="vaca" tam={96} className={styles.cartelVaca} />
      <p className={styles.cartelTexto}>
        <strong className={styles.cartelNumero}>{formato.format(total)}</strong>
        <span>{una ? "persona está" : "personas están"} aprendiendo chino con la vaca</span>
      </p>
      <ul className={styles.cartelRedes}>
        <li>
          <a href={TIKTOK.url} target="_blank" rel="noopener noreferrer" className={styles.cartelRed}>
            <IconoTikTok />
            TikTok
          </a>
        </li>
        <li>
          <a href={YOUTUBE.url} target="_blank" rel="noopener noreferrer" className={styles.cartelRed}>
            <IconoYouTube />
            YouTube
          </a>
        </li>
      </ul>
    </section>
  );
}
