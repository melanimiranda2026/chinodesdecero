import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { correoAutorizado } from "@/lib/panel/acceso";
import { hayMasPaginas } from "@/lib/panel/paginar";
import {
  calcularPanel,
  desdeDe,
  EVENTOS_PANEL,
  INICIO_LIMPIO,
  type Cifra,
  type FilaEvento,
  type Panel,
  type Paso,
  type Periodo,
} from "@/lib/panel/calcular";
import { codigoError, crearClienteServicio, crearClienteSesion, esConfiguracionFaltante } from "@/lib/supabase/servidor";
import estilos from "./panel.module.css";

// Panel privado de la dueña: nunca se indexa y siempre se calcula en el momento.
export const metadata: Metadata = {
  title: "Panel · Chino con la vaca",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const POR_PAGINA = 1000;
const TOPE_FILAS = 100_000;
const META_USUARIOS = 1000;
const META_TRAMO_7 = 70;

const PERIODOS: { valor: Periodo; texto: string }[] = [
  { valor: "7d", texto: "7 días" },
  { valor: "30d", texto: "30 días" },
  { valor: "todo", texto: "Todo" },
];

const NOMBRE_PASO: Record<Paso, string> = {
  entrar: "Entraron",
  tocar_objeto: "Tocaron un objeto",
  living_completo: "Terminaron el living",
  dejar_correo: "Dejaron el correo",
};

function leerPeriodo(p: string | string[] | undefined): Periodo {
  return p === "7d" || p === "todo" ? p : "30d";
}

/** ¿Quién pide la página? Sin sesión válida (o sin configuración para verificarla) no hay acceso. */
async function correoDeSesion(): Promise<string | null> {
  try {
    const cliente = await crearClienteSesion();
    const { data } = await cliente.auth.getUser();
    return data.user?.email ?? null;
  } catch (e) {
    if (esConfiguracionFaltante(e)) return null;
    throw e;
  }
}

type Lectura = { filas: FilaEvento[]; tope: boolean } | { error: string };

/** Lee los eventos del período de a 1.000 filas, hasta el tope. Solo corre en el servidor. */
async function leerEventos(desde: Date | null): Promise<Lectura> {
  let servicio;
  try {
    servicio = crearClienteServicio();
  } catch (e) {
    if (esConfiguracionFaltante(e)) return { error: "Falta la configuración de Supabase en el servidor." };
    throw e;
  }
  const filas: FilaEvento[] = [];
  while (filas.length < TOPE_FILAS) {
    let consulta = servicio
      .from("eventos")
      .select("sesion, nombre, datos, creado")
      .in("nombre", [...EVENTOS_PANEL]);
    if (desde) consulta = consulta.gte("creado", desde.toISOString());
    const { data, error } = await consulta.order("id", { ascending: true }).range(filas.length, filas.length + POR_PAGINA - 1);
    if (error) return { error: `No se pudieron leer los eventos (${codigoError(error)}).` };
    filas.push(...((data ?? []) as FilaEvento[]));
    if (!hayMasPaginas(data)) return { filas, tope: false };
  }
  return { filas, tope: true };
}

const numero = (n: number) => n.toLocaleString("es-CL");
const porcentaje = (p: number | null) => (p === null ? "—" : `${Math.round(p)} %`);

export default async function PaginaPanel({ searchParams }: { searchParams: Promise<{ p?: string | string[] }> }) {
  // La autorización va antes de cualquier consulta.
  if (!correoAutorizado(await correoDeSesion(), process.env.PANEL_CORREOS)) notFound();

  const periodo = leerPeriodo((await searchParams).p);
  const lectura = await leerEventos(desdeDe(periodo, new Date()));

  return (
    <main className={estilos.panel}>
      <header className={estilos.cabecera}>
        <h1>Panel</h1>
        <nav className={estilos.periodos} aria-label="Período">
          {PERIODOS.map(({ valor, texto }) => (
            <Link
              key={valor}
              href={`/panel?p=${valor}`}
              className={valor === periodo ? estilos.activo : undefined}
              aria-current={valor === periodo ? "page" : undefined}
            >
              {texto}
            </Link>
          ))}
        </nav>
      </header>
      <p className={estilos.nota}>
        Cuenta desde el {INICIO_LIMPIO.toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Santiago" })}. Los navegadores marcados con ?yo=1 no cuentan.
      </p>
      {"error" in lectura ? (
        <p className={estilos.aviso}>{lectura.error}</p>
      ) : (
        <Cifras panel={calcularPanel(lectura.filas)} tope={lectura.tope} />
      )}
    </main>
  );
}

function Cifras({ panel, tope }: { panel: Panel; tope: boolean }) {
  const { usuarios, embudo, aprendizaje, disposicion } = panel;
  return (
    <>
      {tope && (
        <p className={estilos.aviso}>
          Se alcanzó el tope de {numero(TOPE_FILAS)} eventos: las cifras cuentan solo los primeros. Elige un período más corto.
        </p>
      )}
      <div className={estilos.tarjetas}>
        <section className={estilos.tarjeta}>
          <h2>Usuarios</h2>
          <p className={estilos.grande}>{numero(usuarios.entraron)}</p>
          <p>
            entraron · meta {numero(META_USUARIOS)} · {numero(usuarios.tocaron)} tocaron un objeto
          </p>
          <Barra valor={usuarios.entraron} total={META_USUARIOS} />
        </section>

        <section className={estilos.tarjeta}>
          <h2>Embudo</h2>
          <ol className={estilos.embudo}>
            {embudo.map((e) => (
              <li key={e.paso}>
                <span>{NOMBRE_PASO[e.paso]}</span>
                <strong>{numero(e.sesiones)}</strong>
                <span className={estilos.suave}>{e.pasa === null
                    ? ""
                    : `${porcentaje(e.pasa * 100)} del paso anterior${e.pocosDatos ? " · pocos datos todavía" : ""}`}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={estilos.tarjeta}>
          <h2>Aprendizaje</h2>
          <p className={estilos.suave}>¿Te acuerdas? · aciertos por días desde que ganó la ficha · meta &gt; {META_TRAMO_7} % a los 7 días</p>
          <ul className={estilos.tramos}>
            {([1, 3, 7] as const).map((t) => (
              <Tramo key={t} titulo={t === 7 ? "7+ días" : t === 3 ? "3-6 días" : "1-2 días"} cifra={aprendizaje[t]} meta={t === 7} />
            ))}
          </ul>
        </section>

        <section className={estilos.tarjeta}>
          <h2>Disposición a pagar</h2>
          <p className={estilos.grande}>{numero(disposicion.avisame)}</p>
          <p>pidieron que les avisen · se mide desde el final de la casa</p>
          <p>
            <strong>{numero(disposicion.correos)}</strong> dejaron el correo
          </p>
        </section>
      </div>

      <section className={estilos.tarjeta}>
        <h2>Por origen</h2>
        {usuarios.porOrigen.length === 0 ? (
          <p className={estilos.suave}>Sin entradas en este período.</p>
        ) : (
          <table className={estilos.tabla}>
            <thead>
              <tr>
                <th scope="col">Origen</th>
                <th scope="col">Entraron</th>
                <th scope="col">Tocaron</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.porOrigen.map((o) => (
                <tr key={o.origen}>
                  <td>{o.origen}</td>
                  <td>{numero(o.entraron)}</td>
                  <td>{numero(o.tocaron)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

function Tramo({ titulo, cifra, meta }: { titulo: string; cifra: Cifra; meta: boolean }) {
  const cumple = meta && cifra.porcentaje !== null && cifra.porcentaje > META_TRAMO_7;
  return (
    <li className={meta ? estilos.tramoMeta : undefined}>
      <span>{titulo}</span>
      <strong className={cumple ? estilos.cumple : undefined}>{porcentaje(cifra.porcentaje)}</strong>
      <span className={estilos.suave}>
        {numero(cifra.casos)} respuestas{cifra.pocosDatos ? " · pocos datos todavía" : ""}
      </span>
    </li>
  );
}

function Barra({ valor, total }: { valor: number; total: number }) {
  const ancho = Math.min(100, (valor / total) * 100);
  return (
    <div className={estilos.barra} role="img" aria-label={`${Math.round(ancho)} % de la meta`}>
      <div style={{ width: `${ancho}%` }} />
    </div>
  );
}
