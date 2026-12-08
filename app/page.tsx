import { PrimeraPantalla } from "@/components/landing/PrimeraPantalla";
import { contarAprendiendo } from "@/lib/aprendiendo";

/** La landing: no carga el juego (la casa vive en /inmersion). */
export default async function Home() {
  const { total } = await contarAprendiendo();
  return (
    <main className="papel-mural">
      <PrimeraPantalla total={total} />
    </main>
  );
}
