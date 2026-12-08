import { PrimeraPantalla } from "@/components/landing/PrimeraPantalla";
import { LoQueHaras } from "@/components/landing/LoQueHaras";
import { Inmersion } from "@/components/landing/Inmersion";
import { Logica } from "@/components/landing/Logica";
import { SobreNiuNiu } from "@/components/landing/SobreNiuNiu";
import { Videos } from "@/components/landing/Videos";
import { Final } from "@/components/landing/Final";
import { contarAprendiendo } from "@/lib/aprendiendo";

/** La landing: no carga el juego (la casa vive en /inmersion). */
export default async function Home() {
  const { total } = await contarAprendiendo();
  return (
    <main className="papel-mural">
      <PrimeraPantalla total={total} />
      <LoQueHaras />
      <Inmersion />
      <Logica />
      <SobreNiuNiu total={total} />
      <Videos />
      <Final />
    </main>
  );
}
