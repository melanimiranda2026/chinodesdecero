"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { textoHanzi, type Silaba } from "@/lib/silabas";
import { COLOR_TONO } from "@/lib/tonos";
import { decir } from "../audio/voz";
import { FONDO_CUARTO } from "../arte/registro";
import { registrar } from "../eventos";
import { LIVING } from "../living/cuarto";
import { LineaTono } from "../living/LineaTono";
import { fichaId } from "../motor/progreso";
import type { Pregunta } from "./elegir";
import styles from "./Recuerdo.module.css";

/** Lo que dura el brillo de la opción correcta antes de cerrar. */
const BRILLO_MS = 1000;
/** Aire alrededor del objeto en el recorte (unidades del cuarto). */
const MARGEN = 12;
const SIN_SILABAS: Silaba[] = [];

export interface ResultadoRecuerdo {
  respondida: boolean;
  acierto?: boolean;
}

/** El cuarto del living recortado a la zona de un objeto (mismo dibujo que se toca en el cuarto). */
function Recorte({ id }: { id: string }) {
  const o = LIVING.objetos.find((x) => x.id === id);
  if (!o) return null;
  const { x, y, w, h } = o.zona;
  const vista = `${x - MARGEN} ${y - MARGEN} ${w + MARGEN * 2} ${h + MARGEN * 2}`;
  const fondo = FONDO_CUARTO.living;
  return (
    <svg viewBox={vista} className={styles.recorte} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      {fondo.tipo === "img" ? <image href={fondo.src} x={0} y={0} width={1000} height={1000} /> : <fondo.Componente />}
    </svg>
  );
}

/**
 * La pregunta diaria 你还记得吗?: la vaca dice una palabra ya ganada y hay que tocar su dibujo entre 3.
 * Nunca traba: se cierra con ✕ o Escape; un error muestra la correcta y sigue con 继续. Sin español a la vista.
 */
export function Recuerdo({
  pregunta,
  alTerminar,
  alMostrar,
}: {
  pregunta: Pregunta;
  alTerminar: (r: ResultadoRecuerdo) => void;
  /** Se llama una vez, al aparecer (la casa guarda que hoy ya se preguntó). */
  alMostrar?: () => void;
}) {
  const objeto = LIVING.objetos.find((o) => fichaId(o.nombre) === pregunta.ficha);
  const silabas = objeto?.nombre ?? SIN_SILABAS;
  const correcta = objeto?.id;

  const [elegida, setElegida] = useState<string | null>(null);
  const [hablando, setHablando] = useState(false);
  const [toma, setToma] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const terminado = useRef(false);
  const resultado = useRef<ResultadoRecuerdo>({ respondida: false });
  const fin = useRef(alTerminar);
  fin.current = alTerminar;
  const mostrar = useRef(alMostrar);
  mostrar.current = alMostrar;
  const vivo = useRef(true);

  const terminar = useCallback(() => {
    if (terminado.current) return;
    terminado.current = true;
    fin.current(resultado.current);
  }, []);

  const sonar = useCallback(async () => {
    if (silabas.length === 0) return;
    setToma((n) => n + 1);
    setHablando(true);
    try {
      await decir(silabas, { juego: "cocina" });
    } catch {
      /* sin voz: la pregunta sigue igual */
    }
    if (vivo.current) setHablando(false);
  }, [silabas]);

  // al aparecer: avisa a la casa y la vaca dice la palabra (decir respeta el silencio y el audio bloqueado)
  useEffect(() => {
    vivo.current = true;
    mostrar.current?.();
    caja.current?.focus();
    void sonar();
    return () => {
      vivo.current = false;
    };
  }, [sonar]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") terminar();
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [terminar]);

  // acierto: brilla un momento y cierra solo
  const acierto = elegida !== null && elegida === correcta;
  useEffect(() => {
    if (!acierto) return;
    const t = setTimeout(terminar, BRILLO_MS);
    return () => clearTimeout(t);
  }, [acierto, terminar]);

  const elegir = (id: string) => {
    if (elegida !== null || terminado.current) return;
    const bien = id === correcta;
    setElegida(id);
    resultado.current = { respondida: true, acierto: bien };
    registrar("recuerdo_respuesta", { ficha: pregunta.ficha, dias: pregunta.dias, acierto: bien });
    if (!bien) void sonar();
  };

  const error = elegida !== null && !acierto;
  return (
    <div className={styles.velo} data-recuerdo>
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby="recuerdo-titulo"
        tabIndex={-1}
        className={styles.ficha}
      >
        <div className={styles.cabeza}>
          <h2 id="recuerdo-titulo" className={styles.titulo}>你还记得吗?</h2>
          <button type="button" className={styles.boton} aria-label="关闭" onClick={terminar}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className={styles.sonido}>
          <button type="button" className={styles.boton} aria-label="🔊" onClick={() => void sonar()}>
            <span aria-hidden="true">🔊</span>
          </button>
          <span className={styles.py} data-pinyin>
            {silabas.map(([, py, t], j) => (
              <span key={j} data-tono={t} style={{ color: COLOR_TONO[t] }}>
                {j > 0 ? " " : ""}
                {py}
              </span>
            ))}
          </span>
        </div>
        <LineaTono s={silabas} activa={hablando} vez={toma} />

        <div className={styles.opciones}>
          {pregunta.opciones.map((id) => {
            const o = LIVING.objetos.find((x) => x.id === id);
            if (!o) return null;
            const esCorrecta = id === correcta;
            return (
              <button
                key={id}
                type="button"
                data-opcion={id}
                aria-label={textoHanzi(o.nombre)}
                className={styles.opcion}
                data-acierto={acierto && esCorrecta ? "true" : undefined}
                data-correcta={error && esCorrecta ? "true" : undefined}
                data-error={error && id === elegida ? "true" : undefined}
                aria-disabled={elegida !== null || undefined}
                onClick={() => elegir(id)}
              >
                <Recorte id={id} />
              </button>
            );
          })}
        </div>

        {error && (
          <button type="button" className={styles.seguir} onClick={terminar}>
            继续
          </button>
        )}
      </div>
    </div>
  );
}
