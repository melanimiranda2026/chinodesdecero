import styles from "./portada.module.css";

const formato = new Intl.NumberFormat("es-CL");

/** El contador de la portada: "1.234 personas están aprendiendo chino con la vaca". Sin número, no se muestra. */
export function Aprendiendo({ total }: { total: number }) {
  if (!(total > 0)) return null;
  const una = total === 1;
  return (
    <p className={styles.aprendiendo} data-testid="aprendiendo">
      <strong className={styles.aprendiendoNumero}>{formato.format(total)}</strong>
      <span>
        {una ? "persona está" : "personas están"} aprendiendo chino con la vaca
      </span>
      <small className={styles.aprendiendoFuente}>en TikTok y YouTube</small>
    </p>
  );
}
