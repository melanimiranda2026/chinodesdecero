"use client";
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { textoHanzi, type Silaba } from "@/lib/silabas";
import { COLOR_TONO } from "@/lib/tonos";
import { acciones, type Accion } from "../cocina/acciones";
import { NOMBRES_COMIDA, OBJETOS, type EstadoCocina } from "../cocina/datos";
import { ARTE, ARTE_REFRI, ARTE_VACA } from "../arte/registro";
import { Capa } from "../arte/Capa";
import { AdornoSvg } from "../living/Foto";
import { FAMILIA } from "../living/familia";
import { Vaca, type Hocico, type Ojos, type Orejas } from "../Vaca";
import pp from "../primer-plano/PrimerPlano.module.css";
import refri from "./Refri.module.css";
import styles from "./PuertaRefri.module.css";
import { COSAS_PUERTA, LISTA, type CosaPuerta } from "./cosas-puerta";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const llena: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" };
type Lugar = { x: number; y: number };
/** Menos que esto (px) es un toque; más, se está moviendo el imán. */
const UMBRAL = 6;
/** Donde la persona dejó cada cosa: se mantiene al volver a mirar el refri (hasta recargar la página). */
const dejadas = new Map<string, Lugar>();
const limitar = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

function Pinyin({ s }: { s: Silaba[] }) {
  return (
    <span className={pp.py} data-texto data-pinyin>
      {s.map(([, py, t], j) => (
        <span key={j} style={{ color: COLOR_TONO[t] }}>{j > 0 ? " " : ""}{py}</span>
      ))}
    </span>
  );
}

/** La foto de la familia, en chico (la misma del living). */
function Familia() {
  return (
    <span className={styles.polaroid}>
      <span className={styles.paisaje}>
        {FAMILIA.map((p) => (
          <span key={p.id} className={styles.pariente} style={{ left: `${p.x}%`, width: `${p.ancho}%`, filter: p.tono, zIndex: p.ancho < 30 ? 2 : 1 }}>
            {/* eslint-disable @next/next/no-img-element */}
            <img src={ARTE_VACA.cuerpo} alt="" draggable={false} style={llena} />
            <img src={ARTE_VACA.ojos.felices} alt="" draggable={false} style={llena} />
            <img src={ARTE_VACA.hocico.sonrisa} alt="" draggable={false} style={llena} />
            {/* eslint-enable @next/next/no-img-element */}
            {p.adorno && <AdornoSvg adorno={p.adorno} />}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Un dibujo a crayón de 小牛: una flor con su pasto y el sol. */
function Flor() {
  return (
    <span className={styles.hoja}>
      <svg viewBox="0 0 100 100" style={llena} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 88 q8 -7 14 0 t14 0 t14 0 t14 0 t14 0 t14 -1" stroke="#919146" strokeWidth="5" />
        <path d="M50 86 C48 74 52 64 50 52 M50 74 q-14 -2 -17 -13 q13 0 17 13 M50 68 q13 -2 16 -12 q-13 0 -16 12" stroke="#258574" strokeWidth="4.5" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M50 31 q-9 -10 0 -18 q9 8 0 18 M47 24 l5 -4" stroke="#C2412D" strokeWidth="4.5" transform={`rotate(${a} 50 37)`} />
        ))}
        <path d="M46 37 q4 -6 8 0 q-4 6 -8 0 M48 37 h4" stroke="#E59D45" strokeWidth="5" />
        <path d="M84 14 q-9 1 -7 8 q5 7 11 1 q3 -8 -4 -9 M69 12 l-4 -2 M70 25 l-5 3 M83 33 l1 5" stroke="#E59D45" strokeWidth="4" />
      </svg>
    </span>
  );
}

const DIBUJOS: Record<Exclude<CosaPuerta["tipo"], "iman">, ReactNode> = {
  familia: <Familia />,
  gato: (
    <span className={styles.polaroid}>
      <span className={styles.retrato}>
        <Capa capa={ARTE.mao.capas.gato} nombre="foto_gato" />
      </span>
    </span>
  ),
  flor: <Flor />,
  nihao: (
    <span className={styles.letras}>
      <b>你</b>
      <b>好</b>
    </span>
  ),
};

/**
 * El refri por fuera, de cerca (después de 看): fotos, un dibujo, la lista de compras e imanes. Tocar algo: la vaca
 * dice qué es. Todo, menos la lista, se puede mover por la puerta. 打开 abre el refri como siempre.
 */
export function PuertaRefri({
  estado, cara, globo, alTocar, alSalir,
}: {
  estado: EstadoCocina;
  cara: { ojos: Ojos; hocico: Hocico; orejas: Orejas; salta: boolean };
  /** Lo que la vaca está diciendo (para el cartel). */
  globo: Silaba[] | null;
  alTocar: (frase: Silaba[]) => void;
  /** 打开, o `null`: ✕. */
  alSalir: (a: Accion | null) => void;
}) {
  const [lugares, setLugares] = useState<Record<string, Lugar>>(() => Object.fromEntries(dejadas));
  const [enMano, setEnMano] = useState<string | null>(null);
  const [rebote, setRebote] = useState<{ id: string; n: number } | null>(null);
  const puertaRef = useRef<HTMLDivElement>(null);
  const inicio = useRef<{ id: string; cx: number; cy: number; de: Lugar; movio: boolean } | null>(null);
  /** El clic que sigue a un arrastre no cuenta como toque. */
  const recienMovido = useRef(false);

  const abrir = acciones("bingxiang", estado).find((a) => a.anim === "abrir");
  const cartel = globo ?? OBJETOS.bingxiang.nombre;

  const tocar = (id: string, frase: Silaba[]) => {
    setRebote((r) => ({ id, n: (r?.n ?? 0) + 1 }));
    alTocar(frase);
  };
  const abajo = (e: PointerEvent<HTMLButtonElement>, c: CosaPuerta) => {
    recienMovido.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    inicio.current = { id: c.id, cx: e.clientX, cy: e.clientY, de: lugares[c.id] ?? { x: c.x, y: c.y }, movio: false };
  };
  const mueve = (e: PointerEvent<HTMLButtonElement>) => {
    const i = inicio.current, caja = puertaRef.current?.getBoundingClientRect();
    if (!i || !caja || !caja.width) return;
    const dx = e.clientX - i.cx, dy = e.clientY - i.cy;
    if (!i.movio && Math.hypot(dx, dy) < UMBRAL) return;
    i.movio = true;
    setEnMano(i.id);
    const l = { x: limitar(i.de.x + (dx / caja.width) * 100, 8, 92), y: limitar(i.de.y + (dy / caja.height) * 100, 6, 94) };
    dejadas.set(i.id, l);
    setLugares((v) => ({ ...v, [i.id]: l }));
  };
  const suelta = () => {
    recienMovido.current = !!inicio.current?.movio;
    inicio.current = null;
    setEnMano(null);
  };

  return (
    <div data-testid="puerta-refri" data-fondo="puerta-refri" className={cx(pp.pp, styles.fondo)}>
      <div className={pp.cartel}>
        <span>
          <span className={pp.hz} data-texto>{textoHanzi(cartel)}</span>
          <Pinyin s={cartel} />
        </span>
      </div>

      <div ref={puertaRef} className={styles.puerta}>
        <span className={styles.rayas} aria-hidden="true" />
        <span className={styles.manija} aria-hidden="true" />

        <div className={styles.lista}>
          {LISTA.map((id) => (
            <button key={id} type="button" data-linea={id} aria-label={textoHanzi(NOMBRES_COMIDA[id])} className={styles.linea} onClick={() => tocar(`lista-${id}`, NOMBRES_COMIDA[id])}>
              <span key={rebote?.id === `lista-${id}` ? rebote.n : 0} className={cx(styles.mini, rebote?.id === `lista-${id}` && refri.rebota)}>
                <Capa capa={ARTE_REFRI[id]} nombre={`lista_${id}`} />
              </span>
              <span data-texto>{textoHanzi(NOMBRES_COMIDA[id])}</span>
            </button>
          ))}
        </div>

        {COSAS_PUERTA.map((c) => {
          const l = lugares[c.id] ?? c;
          const rebota = rebote?.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              data-cosa={c.id}
              aria-label={textoHanzi(c.frase)}
              className={cx(styles.cosa, enMano === c.id && styles.enMano)}
              style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${c.ancho}%` }}
              onPointerDown={(e) => abajo(e, c)}
              onPointerMove={mueve}
              onPointerUp={suelta}
              onPointerCancel={suelta}
              onClick={() => {
                if (recienMovido.current) recienMovido.current = false;
                else tocar(c.id, c.frase);
              }}
            >
              <span key={rebota ? rebote.n : 0} className={cx(styles.dibujo, rebota && refri.rebota)}>
                {c.comida ? <span className={styles.iman}><Capa capa={ARTE_REFRI[c.comida]} nombre={`iman_${c.comida}`} /></span> : c.tipo !== "iman" && DIBUJOS[c.tipo]}
              </span>
            </button>
          );
        })}
      </div>

      <div className={refri.acciones}>
        {abrir && (
          <button type="button" className={refri.boton} aria-label={textoHanzi(abrir.verbo)} onClick={() => alSalir(abrir)}>
            <span aria-hidden="true">{abrir.icono}</span>
            <span className={refri.hz}>{textoHanzi(abrir.verbo)}</span>
            <Pinyin s={abrir.verbo} />
          </button>
        )}
      </div>

      <button type="button" className={pp.cerrar} aria-label="关" data-pinyin="guān" title="关 guān" onClick={() => alSalir(null)}>
        <span aria-hidden="true">✕</span>
      </button>

      <div className={pp.vaca}>
        <Vaca ojos={cara.ojos} hocico={cara.hocico} orejas={cara.orejas} salta={cara.salta} />
      </div>
    </div>
  );
}
