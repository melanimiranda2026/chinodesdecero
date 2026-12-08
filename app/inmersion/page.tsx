import type { Metadata } from "next";
import { Portada } from "@/components/pagina/Portada";
import { Pie } from "@/components/pagina/Pie";
import { Aprendiendo } from "@/components/pagina/Aprendiendo";
import { contarAprendiendo } from "@/lib/aprendiendo";
import styles from "@/components/pagina/pagina.module.css";

const TITULO = "Inmersión · Chino con la vaca";
const DESCRIPCION =
  "Entra a la casa de la vaca: toca los objetos, escúchalos en chino y repite jugando. Hoy empiezas en el living y la cocina se abre jugando.";

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, locale: "es_CL", type: "website", siteName: "Chino con la vaca" },
};

export default async function PaginaInmersion() {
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
