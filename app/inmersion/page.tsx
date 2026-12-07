import { Portada } from "@/components/pagina/Portada";
import { Pie } from "@/components/pagina/Pie";
import { Aprendiendo } from "@/components/pagina/Aprendiendo";
import { contarAprendiendo } from "@/lib/aprendiendo";
import styles from "@/components/pagina/pagina.module.css";

export default async function Home() {
  const { total } = await contarAprendiendo();
  return (
    <main className="papel-mural">
      {/* Landing corta: el juego y el pie (guardar avance). La landing vive en /; la casa, en /inmersion. */}
      <Portada contador={total > 0 ? <Aprendiendo total={total} /> : undefined} />
      <div className={styles.pagina}>
        <Pie />
      </div>
    </main>
  );
}
