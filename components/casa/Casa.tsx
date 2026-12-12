"use client";
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type PointerEvent as EventoPuntero, type ReactNode, type Ref } from "react";
import { textoHanzi } from "@/lib/silabas";
import { OBJETOS, type EstadoCocina, type ObjetoId } from "./cocina/datos";
import { gatoSeVe, lugarGato } from "./cocina/gato";
import { aspectoDe, centroBase, encuadrar, encuadreInicial, enPantalla, objetoBajo, transformCSS } from "./camara";
import { DibujoObjeto } from "./arte/DibujoObjeto";
import { FondoCuarto, FrenteCocina } from "./arte/Capa";
import { Vaca } from "./Vaca";
import { Globo } from "./Globo";
import { Opciones } from "./Opciones";
import { PrimerPlano } from "./primer-plano/PrimerPlano";
import { Refri } from "./refri/Refri";
import { PuertaRefri } from "./refri/PuertaRefri";
import { Receta } from "./receta/Receta";
import { esReceta } from "./gestos/medalla";
import { cuartosAbiertos, Minimapa, type Cuarto } from "./Minimapa";
import { Living } from "./living/Living";
import { LIVING } from "./living/cuarto";
import { completo, progresoVacio } from "./motor/progreso";
import { hoyLocal } from "./fecha";
import { EntradaCasa } from "./EntradaCasa";
import { Recuerdo, type ResultadoRecuerdo } from "./recuerdo/Recuerdo";
import { elegirRecuerdo, type Pregunta } from "./recuerdo/elegir";
import { RelojSolar } from "./RelojSolar";
import type { ProgresoCuarto } from "./motor/tipos";
import type { ControlCuarto } from "./motor/CuartoMotor";
import { useEscenario } from "./useEscenario";
import { Tarjetas, type CapaTarjeta } from "./Tarjetas";
import { desbloquearAudio } from "./audio/voz";
import { musica } from "./audio/sonido";
import { useCasa, type AlEvento, type CasaApi, type Punto } from "./useCasa";
import { NOMBRES_EVENTO, type NombreEvento } from "@/lib/eventos-nombres";
import { EVENTO_AVANCE, avanceInicial, cargarAviso, cargarAvance, guardarAvance, sincronizar, subirAvance, fusionar, unirPalabras, unirCuartos, unirFichas, unirFechas, unirRecuerdo, type Avance, type DetalleAvance } from "./avance";
import { registrar } from "./eventos";
import { origenGuardado } from "./origen";
import { Correo } from "@/components/pagina/Correo";
import styles from "./Casa.module.css";

const IDS = Object.keys(OBJETOS) as ObjetoId[];
/** Menos de esto (unidades del cuarto) es un toque, no un arrastre. */
const UMBRAL_TOQUE = 12;
/** Distancia a (vaca.x, vaca.y - 100) para que el objeto "llegue" a la vaca. */
const RADIO_VACA = 130;

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const pct = (u: number) => `${u / 10}%`;
/** Una secuencia que falla (p. ej. un onEvento que lanza) se registra; nunca queda como rechazo sin atender. */
const registrarFallo = (e: unknown) => console.error("[casa]", e);

type Inicio =
  | { tipo: "obj"; id: ObjetoId; cx: number; cy: number; movio: boolean }
  | { tipo: "vaca"; cx: number; cy: number; x0: number; y0: number; movio: boolean };

/** Clases de las capas que se animan por nombre: la puerta del refri, la tapa del basurero, el pájaro. */
function claseCapa(id: ObjetoId, estado: EstadoCocina, extra: string[]): ((n: string) => string) | undefined {
  if (id === "bingxiang") return (n) => (n === "puerta" ? cx(styles.puerta, estado.bingxiang === "abierto" && styles.puertaAbierta) : "");
  if (id === "lajitong") return (n) => (n === "tapa" ? cx(styles.tapa, extra.includes("tapa") && styles.tapaAbierta) : "");
  if (id === "chuanghu") return (n) => (n === "pajaro" ? styles.pajaro : "");
  if (id === "mao") return (n) => (n === "gato" ? styles.gatoSale : "");
  return undefined;
}

const llegaALaVaca = (p: Punto, vaca: Punto) => Math.hypot(p.x - vaca.x, p.y - (vaca.y - 100)) < RADIO_VACA;

const CONOCIDOS = new Set<string>(NOMBRES_EVENTO);
/** Nombres internos de la casa a nombres del registro de eventos. */
const ALIAS: Record<string, NombreEvento> = { quiz_fin: "quiz_completo" };
const ORDEN_MEDALLA = { bronce: 1, plata: 2, oro: 3 } as const;
const GUARDAR_MS = 500;

/** Lo que la página puede pedirle a la casa desde afuera (el "▶ Jugar ahora" del hero). */
export interface ControlCasa {
  /** Igual que el primer toque en la casa; llamarlo dentro del clic (iOS). No hace nada si ya entró. */
  entrar(): void;
}

export function Casa({ onEvento, ref, activo = true }: { onEvento?: AlEvento; ref?: Ref<ControlCasa>; activo?: boolean }) {
  const avance = useRef<Avance>(avanceInicial());
  const listo = useRef(false);
  const montado = useRef(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Hubo cambios reales (acción, medalla, escuchada) que el servidor aún no tiene. Restaurar nunca lo marca. */
  const sucio = useRef(false);
  /** Cuenta los cambios reales: detecta los que ocurren mientras el GET está en vuelo. */
  const cambios = useRef(0);
  /** Cuenta solo los cambios del estado de la cocina (acciones). */
  const cambiosEstado = useRef(0);
  /** Ya se comparó con la cuenta en esta sesión: recién ahora se puede subir. */
  const sincronizado = useRef(false);
  const enSync = useRef(false);
  /** El estado que acabamos de restaurar: su efecto no cuenta como cambio. */
  const restaurado = useRef<EstadoCocina | null>(null);
  const restaurarRef = useRef<(e: EstadoCocina) => void>(() => {});
  /** Pidió que le avisemos (marcó la casilla): solo entonces "ya estás anotada/o". */
  const [avisado, setAvisado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  /** Copia en estado de avance.current.palabras, para que la mesa se vuelva a pintar. */
  const [palabras, setPalabras] = useState<readonly string[]>([]);
  /** Copia en estado de avance.current.cuartos.living (objeto estable: el motor lo relee cuando cambia). */
  const [progresoLiving, setProgresoLiving] = useState<ProgresoCuarto>(progresoVacio);
  /** Ya dejó su correo (avance.current.correo): la puerta del living lleva a la cocina sin pedirlo. */
  const [conCorreo, setConCorreo] = useState(false);
  /** Lo guardado (al cargar o tras comparar con la cuenta) llega a la mesa, al living y a la puerta. */
  const verPalabras = useCallback(() => {
    setPalabras(avance.current.palabras);
    setProgresoLiving((p) => avance.current.cuartos.living ?? p);
    setConCorreo(!!avance.current.correo);
  }, []);

  const guardarYSubir = useCallback(() => {
    guardarAvance(avance.current);
    if (sincronizado.current && sucio.current) {
      const v = cambios.current;
      void subirAvance(avance.current).then((ok) => {
        if (ok && cambios.current === v) sucio.current = false;
      });
    }
  }, []);

  /** Compara con la cuenta; si no se puede (sin sesión o falla el GET) no sube nada y reintenta en el próximo cambio. */
  const intentarSync = useCallback(async () => {
    if (enSync.current || sincronizado.current) return;
    enSync.current = true;
    const v0 = cambios.current;
    const e0 = cambiosEstado.current;
    let r;
    try {
      r = await sincronizar(avance.current, sucio.current);
    } finally {
      enSync.current = false;
    }
    if (!montado.current || r.tipo === "sin-sesion" || r.tipo === "fallo") return;
    sincronizado.current = true;
    if (cambios.current !== v0) {
      // Hubo cambios locales durante el GET: se conservan y se les suma lo del servidor.
      // El estado de la cocina solo es el local si el estado mismo cambió durante el GET.
      if (r.tipo === "remoto") {
        const f = fusionar(avance.current, r.avance, cambiosEstado.current !== e0);
        avance.current = f;
        if (cambiosEstado.current === e0) {
          restaurado.current = f.estado;
          restaurarRef.current(f.estado);
        }
      } else {
        avance.current = {
          ...avance.current,
          palabras: unirPalabras(r.palabras, avance.current.palabras),
          cuartos: unirCuartos(r.cuartos, avance.current.cuartos),
          fichas: unirFichas(r.fichas, avance.current.fichas),
          fechasFichas: unirFechas(r.fechasFichas, avance.current.fechasFichas),
          recuerdo: unirRecuerdo(r.recuerdo, avance.current.recuerdo),
        };
      }
      sucio.current = true;
      verPalabras();
      guardarYSubir();
      return;
    }
    if (r.tipo === "remoto") {
      // un correo dejado mientras volaba el GET gana sobre el del servidor
      const correo = avance.current.correo ?? r.avance.correo;
      avance.current = correo ? { ...r.avance, correo } : r.avance;
      sucio.current = r.subir; // solo queda por subir lo que el servidor no tenía (palabras)
      guardarAvance(avance.current);
      restaurado.current = r.avance.estado;
      restaurarRef.current(r.avance.estado);
      if (r.subir) guardarYSubir();
    } else {
      avance.current = {
          ...avance.current,
          palabras: unirPalabras(r.palabras, avance.current.palabras),
          cuartos: unirCuartos(r.cuartos, avance.current.cuartos),
          fichas: unirFichas(r.fichas, avance.current.fichas),
          fechasFichas: unirFechas(r.fechasFichas, avance.current.fechasFichas),
          recuerdo: unirRecuerdo(r.recuerdo, avance.current.recuerdo),
        };
      sucio.current = true;
      guardarYSubir();
    }
    verPalabras();
  }, [guardarYSubir, verPalabras]);

  /** Guarda tras ~500 ms sin cambios; mientras no se haya comparado con la cuenta, lo intenta de nuevo. */
  const programar = useCallback(() => {
    if (!listo.current) return;
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => {
      temporizador.current = null;
      guardarAvance(avance.current);
      if (!sincronizado.current) void intentarSync();
      else guardarYSubir();
    }, GUARDAR_MS);
  }, [guardarYSubir, intentarSync]);
  const marcar = useCallback(() => {
    sucio.current = true;
    cambios.current++;
    programar();
  }, [programar]);

  const alEvento = useCallback<AlEvento>(
    (nombre, datos) => {
      const n = ALIAS[nombre] ?? nombre;
      if (CONOCIDOS.has(n)) registrar(n as NombreEvento, datos);
      if (nombre === "gesto_completo" && datos && typeof datos.anim === "string" && typeof datos.medalla === "string") {
        const m = datos.medalla as keyof typeof ORDEN_MEDALLA;
        const previa = avance.current.medallas[datos.anim];
        if (m in ORDEN_MEDALLA && (!previa || ORDEN_MEDALLA[m] > ORDEN_MEDALLA[previa])) {
          avance.current = { ...avance.current, medallas: { ...avance.current.medallas, [datos.anim]: m } };
          marcar();
        }
      }
      onEvento?.(nombre, datos);
    },
    [onEvento, marcar],
  );
  const alEscuchar = useCallback(
    (id: string) => {
      if (avance.current.escuchadas.includes(id)) return;
      avance.current = { ...avance.current, escuchadas: [...avance.current.escuchadas, id] };
      marcar();
    },
    [marcar],
  );
  /** La mesa avisa en cada toque, también de una palabra ya abierta: esas no cuentan. */
  const alAbrirPalabra = useCallback(
    (id: string) => {
      if (avance.current.palabras.includes(id)) return;
      avance.current = { ...avance.current, palabras: [...avance.current.palabras, id] };
      verPalabras();
      marcar();
    },
    [marcar, verPalabras],
  );
  /** El living cambió: se guarda su progreso y se suman las fichas recién ganadas. */
  const alCambiarLiving = useCallback(
    (p: ProgresoCuarto, nuevas: string[]) => {
      const fechasFichas = { ...avance.current.fechasFichas };
      const fichas = unirFichas(avance.current.fichas, nuevas);
      for (const id of nuevas) if (fichas.includes(id) && !fechasFichas[id]) fechasFichas[id] = hoyLocal();
      avance.current = { ...avance.current, cuartos: { ...avance.current.cuartos, living: p }, fichas, fechasFichas };
      setProgresoLiving(p);
      marcar();
    },
    [marcar],
  );
  /** La pregunta 你还记得吗? de hoy (se elige al montar con el avance guardado); null = no hay o ya se cerró. */
  const [pregunta, setPregunta] = useState<Pregunta | null>(null);
  /** Al aparecer la pregunta: hoy ya se preguntó, aunque se cierre sin responder. */
  const alMostrarRecuerdo = useCallback(() => {
    const hoy = hoyLocal();
    if (avance.current.recuerdo.ultimoDia === hoy) return;
    avance.current = { ...avance.current, recuerdo: { ...avance.current.recuerdo, ultimoDia: hoy } };
    marcar();
  }, [marcar]);
  const alTerminarRecuerdo = useCallback(
    (r: ResultadoRecuerdo) => {
      const p = pregunta;
      setPregunta(null);
      if (!p || !r.respondida) return;
      const hecho = `${p.ficha}@${p.tramo}`;
      const { recuerdo } = avance.current;
      if (recuerdo.hechos.includes(hecho)) return;
      avance.current = { ...avance.current, recuerdo: { ...recuerdo, hechos: [...recuerdo.hechos, hecho] } };
      marcar();
    },
    [pregunta, marcar],
  );
  const casa = useCasa(alEvento, { alEscuchar });
  const { restaurar } = casa;
  useEffect(() => {
    restaurarRef.current = restaurar;
  }, [restaurar]);

  // Una acción cambió el estado de la cocina: se guarda. Restaurar no cuenta como cambio.
  useEffect(() => {
    if (!listo.current || casa.estado === restaurado.current) return;
    avance.current = { ...avance.current, estado: casa.estado };
    cambiosEstado.current++;
    marcar();
  }, [casa.estado, marcar]);

  // Al montar: restaura el avance guardado, lee la URL y se compara con la cuenta (si hay sesión).
  useEffect(() => {
    montado.current = true;
    avance.current = cargarAvance();
    restaurado.current = avance.current.estado;
    restaurar(avance.current.estado);
    verPalabras();
    setAvisado(cargarAviso());
    setPregunta(elegirRecuerdo(avance.current, hoyLocal()));
    listo.current = true;

    const url = new URL(window.location.href);
    const ok = url.searchParams.get("bienvenida") === "1";
    const fallo = url.searchParams.get("enlace") === "fallo";
    if (ok || fallo) {
      setAviso(
        ok
          ? "¡Listo! Tu avance quedó guardado en esta cuenta."
          : "Ese enlace ya no funciona. Pide uno nuevo dejando tu correo otra vez.",
      );
      url.searchParams.delete("bienvenida");
      url.searchParams.delete("enlace");
      try {
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch {
        /* nada */
      }
    }
    void intentarSync();

    // El correo se deja desde un formulario (tarjeta o pie de página): llega por este aviso, en memoria.
    const alCambiar = (e: Event) => {
      const d = (e as CustomEvent<DetalleAvance>).detail;
      if (d?.avisar) setAvisado(true);
      const c = d?.correo;
      if (!c) return;
      avance.current = { ...avance.current, correo: c };
      // no espera que confirme el enlace: con el correo enviado ya puede seguir a la cocina
      setConCorreo(true);
      programar();
    };
    const guardarYa = () => {
      if (temporizador.current) clearTimeout(temporizador.current);
      temporizador.current = null;
      guardarAvance(avance.current);
    };
    const alOcultar = () => {
      if (document.visibilityState === "hidden") guardarYa();
    };
    window.addEventListener(EVENTO_AVANCE, alCambiar);
    window.addEventListener("pagehide", guardarYa);
    document.addEventListener("visibilitychange", alOcultar);
    return () => {
      montado.current = false;
      window.removeEventListener(EVENTO_AVANCE, alCambiar);
      window.removeEventListener("pagehide", guardarYa);
      document.removeEventListener("visibilitychange", alOcultar);
      if (temporizador.current) {
        clearTimeout(temporizador.current);
        temporizador.current = null;
        guardarAvance(avance.current); // lo pendiente (<500 ms) no se pierde
      }
    };
  }, [restaurar, intentarSync, programar, verPalabras]);

  const livingCompleto = completo(LIVING, progresoLiving);
  const abiertos = useMemo(() => cuartosAbiertos(livingCompleto, conCorreo), [livingCompleto, conCorreo]);

  // El aviso (enlace bueno o vencido) se muestra arriba, dentro de la casa.
  // Siempre abre con la casa entera; después, el cuarto donde quedó: la cocina solo si ya pasó el living y dejó su correo.
  return (
    <CasaVista
      ref={ref}
      casa={casa}
      activo={activo}
      entradaCasa
      cuartoInicial={livingCompleto && conCorreo ? "cocina" : "living"}
      abiertos={abiertos}
      conCorreo={conCorreo}
      anotado={avisado}
      aviso={aviso}
      formulario={<Correo origen="pronto" />}
      palabras={palabras}
      alAbrirPalabra={alAbrirPalabra}
      progresoLiving={progresoLiving}
      alCambiarLiving={alCambiarLiving}
      alEvento={alEvento}
      recuerdo={pregunta && <Recuerdo pregunta={pregunta} alMostrar={alMostrarRecuerdo} alTerminar={alTerminarRecuerdo} />}
    />
  );
}

const SIN_PALABRAS: readonly string[] = [];
const nada = () => {};
const LIVING_VACIO: ProgresoCuarto = progresoVacio();
/** La vista sola (sin `Casa`, en las pruebas): los dos cuartos abiertos y la puerta del living no pide correo. */
const TODOS_ABIERTOS = cuartosAbiertos(true, true);

/** La vista de la casa: recibe el estado del hook y traduce los punteros a sus funciones. */
export function CasaVista({
  casa,
  anotado = false,
  aviso = null,
  formulario,
  ref,
  activo = true,
  palabras = SIN_PALABRAS,
  alAbrirPalabra = nada,
  progresoLiving = LIVING_VACIO,
  alCambiarLiving = nada,
  alEvento,
  entradaCasa = false,
  cuartoInicial = "cocina",
  abiertos = TODOS_ABIERTOS,
  conCorreo = true,
  recuerdo,
}: {
  casa: CasaApi;
  /** Abre con la casa entera (`EntradaCasa`) y recién después muestra `cuartoInicial`. */
  entradaCasa?: boolean;
  /** El cuarto que se ve al cargar (con `entradaCasa`, el de cuando termina la entrada). */
  cuartoInicial?: Cuarto;
  /** Cuartos que el minimapa deja pisar. */
  abiertos?: readonly Cuarto[];
  /** Ya dejó su correo: la puerta del living completo lleva a la cocina; si no, primero lo pide. */
  conCorreo?: boolean;
  /** Palabras ya abiertas en la mesa del living (avance.palabras). */
  palabras?: readonly string[];
  /** Se tocó una palabra en la mesa (también una ya abierta). */
  alAbrirPalabra?: (id: string) => void;
  /** Progreso guardado del living (avance.cuartos.living). */
  progresoLiving?: ProgresoCuarto;
  /** El living cambió: `nuevas` = fichas recién ganadas. */
  alCambiarLiving?: (p: ProgresoCuarto, nuevas: string[]) => void;
  /** Eventos del living (ficha_ganada, accion_lograda, cuarto_completo). */
  alEvento?: AlEvento;
  /** false = la pestaña del navegador está oculta: las tarjetas esperan (sin ver_metodo ni foco) hasta que vuelva a verse. */
  activo?: boolean;
  ref?: Ref<ControlCasa>;
  /** Pidió que le avisemos cuando abran los cuartos. */
  anotado?: boolean;
  /** Mensaje del enlace del correo (se muestra arriba, dentro de la casa). */
  aviso?: string | null;
  formulario?: ReactNode;
  /** La pregunta 你还记得吗?: se muestra recién cuando termina la entrada (el cuarto inicial ya se puede jugar). */
  recuerdo?: ReactNode;
}) {
  const { estado, camara, vaca, cara, globo, opciones, ocupado, posiciones, clases, particulas, gatoVisto } = casa;
  const mundoRef = useRef<HTMLDivElement>(null);
  const ini = useRef<Inicio | null>(null);
  const sinClick = useRef(false);
  const [arrObj, setArrObj] = useState<{ id: ObjetoId; x: number; y: number } | null>(null);
  const [arrVaca, setArrVaca] = useState<Punto | null>(null);
  // Ya no hay tarjeta de entrada: el primer toque en la casa (el Play de la casa entera, o "Jugar ahora")
  // desbloquea el audio; con la casa entera, recién ahí empieza la entrada.
  const [entrada, setEntrada] = useState(true);
  // El aviso del enlace se ve arriba y se cierra con ✕ o solo a los 8 s.
  const [avisoCerrado, setAvisoCerrado] = useState<string | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAvisoCerrado(aviso), 8000);
    return () => clearTimeout(id);
  }, [aviso]);
  const [pronto, setPronto] = useState(false);
  // Tamaño real del escenario: en celular vertical deja de ser cuadrado y la cámara se encuadra con zoom y paneo.
  const { ref: escenarioRef, tam, medido } = useEscenario();
  // La casa entera abre la web; al terminar se ve el cuarto donde quedó (lo decide Casa).
  const [enCasaEntera, setEnCasaEntera] = useState(entradaCasa);
  // El cuarto a la vista (no se guarda: sale del avance). useCasa sigue montado: la cocina no se pierde.
  const [cuarto, setCuarto] = useState<Cuarto>(cuartoInicial);
  const living = cuarto === "living";
  // La puerta del living completo, sin correo, abre la tarjeta "salida".
  const [salida, setSalida] = useState(false);
  /** La puerta del living, para el 厨房 cerrado del minimapa. */
  const livingCtl = useRef<ControlCuarto>(null);
  /** Cuántas veces se cambió de cuarto: cada cambio monta un fundido nuevo (0 = recién cargado, sin fundido). */
  const [fundidos, setFundidos] = useState(0);
  const aspecto = aspectoDe(tam.w, tam.h);
  const vertical = aspecto > 1;
  // Paneo del dedo sobre el piso; cada vez que la casa mueve la cámara (enfoque, ⤢, quiz) se olvida.
  const [paneo, setPaneo] = useState<{ x: number; y: number } | null>(null);
  const [camaraPrevia, setCamaraPrevia] = useState(camara);
  if (camaraPrevia !== camara) {
    setCamaraPrevia(camara);
    setPaneo(null);
  }
  const pan = paneo ?? { x: 0, y: 0 };
  const vista = encuadrar(camara, tam.w, tam.h, pan);
  const piso = useRef<{ cx: number; cy: number; x0: number; y0: number; movio: boolean } | null>(null);
  const [paneando, setPaneando] = useState(false);
  const quiz = casa.quiz;
  // lámpara apagada: el cuarto se oscurece, salvo durante el 玩 (se juega a luz normal)
  const oscura = !living && estado.deng === "apagada" && !quiz;
  // a mitad de una secuencia (refri, primer plano, receta) o del 玩 no se cambia de cuarto
  const cambiarCuarto = (c: Cuarto) => {
    if (ocupado || quiz || c === cuarto) return;
    casa.callarVaca(); // corta la voz y lo que venía después (很热, 你好, el nombre tras el pop)
    // un segundo dedo en el minimapa a mitad de un arrastre: el arrastre se suelta sin efecto
    ini.current = null;
    piso.current = null;
    sinClick.current = false;
    setArrObj(null);
    setArrVaca(null);
    setPaneando(false);
    setFundidos((n) => n + 1);
    setCuarto(c);
  };
  const avisar = (nombre: NombreEvento, datos?: Record<string, unknown>) => (alEvento ? alEvento(nombre, datos) : registrar(nombre, datos));
  /** La puerta del living (cuarto completo): con correo, a la cocina; sin él, primero lo pide. */
  const salirDelLivingAhora = () => {
    if (conCorreo) {
      avisar("salir_cuarto", { desde: "living", a: "cocina" });
      cambiarCuarto("cocina");
      return;
    }
    avisar("pedir_correo_salida", { cuarto: "living" });
    setSalida(true);
  };
  // estable para que el living (memo) no se repinte
  const salirRef = useRef(salirDelLivingAhora);
  useEffect(() => {
    salirRef.current = salirDelLivingAhora;
  });
  const salirDelLiving = useCallback(() => salirRef.current(), []);
  // Llegó el correo con la tarjeta "salida" abierta: se cierra y pasa a la cocina, sin esperar que confirme el enlace.
  useEffect(() => {
    if (!salida || !conCorreo) return;
    setSalida(false);
    salirRef.current();
  }, [salida, conCorreo]);

  /** El primer toque llegó durante la casa entera: la vaca de la cocina saluda al terminarla, si se queda ahí. */
  const saludoPendiente = useRef(false);
  const cuartoInicialRef = useRef(cuartoInicial);
  useEffect(() => {
    cuartoInicialRef.current = cuartoInicial;
  });
  const { saludar } = casa;
  const terminarEntrada = useCallback(() => {
    const c = cuartoInicialRef.current;
    setEnCasaEntera(false);
    setCuarto(c);
    setFundidos((n) => n + 1);
    if (saludoPendiente.current && c === "cocina") saludar();
    saludoPendiente.current = false;
  }, [saludar]);
  const entrar = () => {
    if (!entrada) return;
    registrar("entrar", { origen: origenGuardado(window.location.href, document.referrer) });
    desbloquearAudio(); // dentro del toque: así iOS deja sonar el audio
    musica.tocar("cocina");
    setEntrada(false);
    // la vaca de la cocina saluda solo si se la ve: durante la casa entera espera; en el living no
    if (enCasaEntera) saludoPendiente.current = true;
    else if (!living) casa.saludar();
  };
  useImperativeHandle(ref, () => ({ entrar }));
  const capa: CapaTarjeta | null = !activo ? null : quiz?.fase === "fin" ? "metodo" : salida ? "salida" : pronto ? "pronto" : null;

  // Pestaña oculta con el refri abierto: se sale sin aplicar nada (y la casa no queda trabada).
  const { refri, cerrarRefri, puerta, salirPuerta } = casa;
  useEffect(() => {
    if (!activo && refri) cerrarRefri();
    if (!activo && puerta) salirPuerta(null);
  }, [activo, refri, cerrarRefri, puerta, salirPuerta]);
  // 做饭 se hace en la receta (no en el primer plano de girar); con la pestaña oculta se sale sin cocinar.
  const receta = casa.primerPlano && esReceta(casa.primerPlano.accion.anim) ? casa.primerPlano : null;
  const { cancelarPrimerPlano } = casa;
  useEffect(() => {
    if (!activo && receta) cancelarPrimerPlano();
  }, [activo, receta, cancelarPrimerPlano]);

  // La tarjeta del método aparece una vez al terminar el 玩.
  useEffect(() => {
    if (capa === "metodo") registrar("ver_metodo");
  }, [capa]);

  /** px de pantalla → unidades del cuarto (el ancho del mundo ya incluye el zoom). */
  const aUnidades = (px: number) => {
    const w = mundoRef.current?.getBoundingClientRect().width ?? 0;
    return w ? (px / w) * 1000 : 0;
  };
  const delta = (e: EventoPuntero, i: Inicio) => ({ dx: aUnidades(e.clientX - i.cx), dy: aUnidades(e.clientY - i.cy) });
  const capturar = (e: EventoPuntero<HTMLElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* jsdom / navegadores viejos */
    }
  };

  // ---- objetos ----
  const objetoAbajo = (e: EventoPuntero<HTMLElement>, id: ObjetoId) => {
    sinClick.current = false;
    if (ocupado || estado[id] === "nada") return;
    e.stopPropagation();
    capturar(e);
    ini.current = { tipo: "obj", id, cx: e.clientX, cy: e.clientY, movio: false };
  };
  const objetoMueve = (e: EventoPuntero<HTMLElement>, id: ObjetoId) => {
    const i = ini.current;
    if (!i || i.tipo !== "obj" || i.id !== id) return;
    const { dx, dy } = delta(e, i);
    if (!i.movio && Math.hypot(dx, dy) < UMBRAL_TOQUE) return;
    if (OBJETOS[id].fijo) return; // el refri no se arrastra: se le lleva la vaca
    if (!i.movio) {
      i.movio = true;
      casa.empezarArrastre();
    }
    setArrObj({ id, x: OBJETOS[id].x + dx, y: OBJETOS[id].y + dy });
  };
  const objetoSuelta = (e: EventoPuntero<HTMLElement>, id: ObjetoId, cancelado: boolean) => {
    const i = ini.current;
    if (!i || i.tipo !== "obj" || i.id !== id) return;
    ini.current = null;
    setArrObj(null); // vuelve a su lugar con la transición de left/top
    if (!i.movio) return; // el click que sigue es el toque
    sinClick.current = true;
    const { dx, dy } = delta(e, i);
    if (!cancelado && llegaALaVaca({ x: OBJETOS[id].x + dx, y: OBJETOS[id].y + dy }, vaca)) casa.soltarObjetoEnVaca(id).catch(registrarFallo);
  };
  const objetoClick = (id: ObjetoId) => {
    if (sinClick.current) {
      sinClick.current = false;
      return;
    }
    casa.tocar(id).catch(registrarFallo);
  };

  // ---- vaca ----
  const vacaAbajo = (e: EventoPuntero<HTMLElement>) => {
    sinClick.current = false;
    if (ocupado) return;
    e.stopPropagation();
    capturar(e);
    ini.current = { tipo: "vaca", cx: e.clientX, cy: e.clientY, x0: vaca.x, y0: vaca.y, movio: false };
  };
  const vacaMueve = (e: EventoPuntero<HTMLElement>) => {
    const i = ini.current;
    if (!i || i.tipo !== "vaca") return;
    const { dx, dy } = delta(e, i);
    if (!i.movio && Math.hypot(dx, dy) < UMBRAL_TOQUE) return;
    if (!i.movio) {
      i.movio = true;
      casa.empezarArrastre();
    }
    setArrVaca({ x: i.x0 + dx, y: i.y0 + dy });
  };
  const vacaSuelta = (e: EventoPuntero<HTMLElement>, cancelado: boolean) => {
    const i = ini.current;
    if (!i || i.tipo !== "vaca") return;
    ini.current = null;
    setArrVaca(null);
    if (!i.movio) return;
    sinClick.current = true;
    const { dx, dy } = delta(e, i);
    casa.soltarVaca(cancelado ? i.x0 : i.x0 + dx, cancelado ? i.y0 : i.y0 + dy).catch(registrarFallo);
  };
  const vacaClick = () => {
    if (sinClick.current) {
      sinClick.current = false;
      return;
    }
    casa.tocarVaca();
  };

  // ---- lo que se ve mientras se arrastra ----
  const vacaVista = arrVaca ?? vaca;
  const vacaEsObjetivo = !!arrObj && llegaALaVaca(arrObj, vaca);
  const objetoObjetivo = arrVaca ? objetoBajo(arrVaca, estado) : null;
  const ojos = vacaEsObjetivo || objetoObjetivo ? "sorpresa" : cara.ojos;

  // ---- piso: tocar vuelve a ver todo; en vertical, arrastrar panea la cámara ----
  const pisoAbajo = (e: EventoPuntero<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (!vertical) {
      casa.verTodo(); // en cuadrado, como siempre: al tocar
      return;
    }
    if (ocupado) return;
    capturar(e);
    // el paneo se mide desde el mismo centro que usa encuadrar (en "ver todo" vertical, X_VERTICAL)
    const b = centroBase(camara, tam.w, tam.h);
    piso.current = { cx: e.clientX, cy: e.clientY, x0: vista.x - b.x, y0: vista.y - b.y, movio: false };
  };
  const pisoMueve = (e: EventoPuntero<HTMLDivElement>) => {
    const p = piso.current;
    if (!p) return;
    const dx = aUnidades(e.clientX - p.cx);
    const dy = aUnidades(e.clientY - p.cy);
    if (!p.movio && Math.hypot(dx, dy) < UMBRAL_TOQUE) return;
    if (!p.movio) {
      p.movio = true;
      setPaneando(true);
    }
    setPaneo({ x: p.x0 - dx, y: p.y0 - dy });
  };
  const pisoSuelta = (cancelado: boolean) => {
    const p = piso.current;
    if (!p) return;
    piso.current = null;
    setPaneando(false);
    if (p.movio || cancelado) return;
    setPaneo(null);
    casa.verTodo();
  };

  // el zoom que cuenta para el globo es el relativo al encuadre de "ver todo" (en vertical ya parte con zoom)
  const zoomRel = vista.s / encuadreInicial(tam.w, tam.h).s;
  const pGlobo = enPantalla(vista, vaca.x, vaca.y - 170 / Math.max(1, zoomRel * 0.8), aspecto);

  return (
    <div
      className={styles.casa}
      data-casa
      onPointerDownCapture={entrar}
      onClickCapture={entrar} // teclado y switch: Enter/Espacio dan click sin pointerdown
      data-vertical={vertical || undefined}
      data-ocupado={ocupado || undefined}
      data-primer-plano={casa.primerPlano ? `${casa.primerPlano.objeto}:${casa.primerPlano.accion.anim}` : undefined}
    >
      {aviso && avisoCerrado !== aviso && (
        <div className={styles.aviso}>
          <p role="status">{aviso}</p>
          <button type="button" aria-label="Cerrar" onClick={() => setAvisoCerrado(aviso)}>
            ✕
          </button>
        </div>
      )}
      <div className={styles.interior} inert={capa !== null}>
      <div ref={escenarioRef} className={styles.escenario} data-medido={medido || undefined} data-oscura={oscura || undefined}>
        {/* la casa entera abre la web: mientras tanto no hay cuarto ni botones */}
        {enCasaEntera ? (
          <EntradaCasa alTerminar={terminarEntrada} empezada={!entrada} />
        ) : (
        <>
        {living ? (
          <Living
            abiertas={palabras}
            alAbrir={alAbrirPalabra}
            activo={activo}
            progreso={progresoLiving}
            alCambiar={alCambiarLiving}
            alEvento={alEvento}
            alSalir={salirDelLiving}
            ref={livingCtl}
          />
        ) : (
        <div
          ref={mundoRef}
          className={cx(styles.mundo, paneando && styles.paneando)}
          style={{ transform: transformCSS(vista, aspecto) }}
          onPointerDown={pisoAbajo}
          onPointerMove={pisoMueve}
          onPointerUp={() => pisoSuelta(false)}
          onPointerCancel={() => pisoSuelta(true)}
        >
          <FondoCuarto cuarto="cocina" />

          {IDS.map((id, i) => {
            const o = OBJETOS[id];
            const gato = id === "mao";
            // el gato: solo la cola en su escondite (en el basurero no se ve); encontrado, entero
            if (gato && !gatoSeVe(estado.mao, estado.chuanghu, gatoVisto)) return null;
            const arrastrado = arrObj?.id === id;
            const p = arrastrado ? arrObj : posiciones[id] ?? (gato ? lugarGato(estado.mao) : o);
            const extra = clases[id] ?? [];
            return (
              <button
                // el gato cambia de escondite sin cruzar el cuarto
                key={gato ? `mao:${estado.mao}` : id}
                type="button"
                data-objeto={id}
                aria-label={textoHanzi(o.nombre)}
                className={cx(
                  styles.objeto,
                  // el refri no "respira": tan grande, parecía flotar sobre el piso
                  id !== "bingxiang" && !arrastrado && !posiciones[id] && styles.idle,
                  arrastrado && styles.arrastrando,
                  !!posiciones[id] && styles.llevado,
                  extra.includes("directo") && styles.directo,
                  objetoObjetivo === id && styles.objetivo,
                  estado[id] === "nada" && styles.nada,
                )}
                style={{ left: pct(p.x), top: pct(p.y), width: pct(o.w), animationDelay: `${-(i * 0.7)}s` }}
                onPointerDown={(e) => objetoAbajo(e, id)}
                onPointerMove={(e) => objetoMueve(e, id)}
                onPointerUp={(e) => objetoSuelta(e, id, false)}
                onPointerCancel={(e) => objetoSuelta(e, id, true)}
                onClick={() => objetoClick(id)}
              >
                <div
                  className={cx(
                    styles.dibujo,
                    extra.includes("tiembla") && styles.tiembla,
                    extra.includes("inclina") && styles.inclina,
                    extra.includes("encoge") && styles.encoge,
                    extra.includes("alza") && styles.alza,
                  )}
                >
                  <DibujoObjeto
                    id={id}
                    estado={gato && gatoVisto ? "visto" : estado[id]}
                    extras={id === "chuanghu" && estado.chuanghu === "abierta" && extra.includes("pajaro") ? ["pajaro"] : undefined}
                    claseCapa={claseCapa(id, estado, extra)}
                  />
                </div>
              </button>
            );
          })}

          <FrenteCocina />

          {/* lámpara apagada: el cuarto se oscurece; la vaca, las partículas y la UI quedan encima */}
          {oscura && <div className={styles.oscuro} aria-hidden="true" />}

          {particulas.map((q) => {
            const estilo: CSSProperties & Record<string, string | number | undefined> = {
              left: pct(q.x),
              top: pct(q.y),
              background: q.color,
              animationDelay: q.retraso ? `${q.retraso}s` : undefined,
            };
            if (q.tam) Object.assign(estilo, { width: `${q.tam}%`, height: `${q.tam}%` });
            if (q.dx !== undefined) Object.assign(estilo, { "--dx": `${q.dx}px`, "--dy": `${q.dy}px` });
            return (
              <div key={q.clave} className={styles[q.tipo]} style={estilo} aria-hidden="true">
                {q.tipo === "brillo" ? "✦" : null}
              </div>
            );
          })}

          <button
            type="button"
            aria-label="牛"
            data-vaca
            className={cx(styles.vaca, arrVaca && styles.vacaArrastrando, vacaEsObjetivo && styles.vacaObjetivo, cara.sentada && styles.vacaSentada)}
            style={{ left: pct(vacaVista.x), top: pct(vacaVista.y) }}
            onPointerDown={vacaAbajo}
            onPointerMove={vacaMueve}
            onPointerUp={(e) => vacaSuelta(e, false)}
            onPointerCancel={(e) => vacaSuelta(e, true)}
            onClick={vacaClick}
          >
            <div className={styles.sombra} />
            <Vaca ojos={ojos} hocico={cara.hocico} orejas={cara.orejas} salta={cara.salta} />
          </button>
        </div>
        )}

        {recuerdo}

        {fundidos > 0 && <div key={fundidos} data-fundido className={styles.fundido} aria-hidden="true" />}

        {/* botón 玩, marcador de estrellas y 🔊 (solo en la cocina) */}
        {!living && <button
          type="button"
          className={styles.jugar}
          aria-label="玩"
          aria-pressed={!!quiz}
          data-activo={quiz ? "true" : undefined}
          disabled={ocupado || (!!quiz && quiz.fase !== "juego")}
          onClick={() => casa.empezarQuiz()}
        >
          <span className={styles.jugarHz}>玩</span>
          <span data-pinyin>wán</span>
        </button>}
        {/* en el living el reloj lo pone el motor; la cocina queda a mediodía hasta su etapa */}
        {!living && <RelojSolar hora={12} className={styles.relojCocina} />}
        {!living && quiz && (
          <>
            <div className={styles.marcador} data-testid="marcador" aria-hidden="true">
              {"★".repeat(quiz.aciertos) + "☆".repeat(quiz.rondas.length - quiz.aciertos)}
            </div>
            {quiz.fase === "juego" && (
              <button type="button" className={styles.repetir} aria-label="🔊" disabled={ocupado} onClick={() => casa.repetirQuiz()}>
                🔊
              </button>
            )}
          </>
        )}
        <Minimapa cuartoActual={cuarto} abiertos={abiertos} anotado={anotado} alCambiar={cambiarCuarto} alTocarBloqueado={(c) => {
          registrar("tocar_bloqueado");
          // la cocina no abre "pronto": se abre completando el living. Igual que su puerta cerrada:
          // boing (si nada suena) y la bandeja muestra lo que falta; completo y sin correo, la tarjeta salida.
          if (c === "cocina" && living && livingCtl.current) {
            livingCtl.current.tocarPuerta();
            return false;
          }
          setPronto(true);
        }} />

        {!living && globo && <Globo silabas={globo} x={Math.max(12, Math.min(88, pGlobo.x))} y={Math.max(16, pGlobo.y)} />}

        {!living && opciones && (
          <Opciones
            id={opciones.id}
            lista={opciones.lista}
            camara={vista}
            vertical={vertical}
            aspecto={aspecto}
            alElegir={(a) => casa.elegir(opciones.id, a).catch(registrarFallo)}
          />
        )}

        {!living && camara.s > 1 && (
          <button type="button" className={styles.alejar} aria-label="全部" title="全部 quán bù" disabled={ocupado} onClick={() => casa.verTodo()}>
            ⤢
          </button>
        )}

        {/* El primer plano va encima de todo el escenario y avisa con la medalla al terminar. */}
        {casa.primerPlano && !receta && (
          <PrimerPlano
            key={`${casa.primerPlano.objeto}:${casa.primerPlano.accion.anim}`}
            accion={casa.primerPlano.accion}
            objeto={casa.primerPlano.objeto}
            estado={estado}
            alTerminar={casa.terminarPrimerPlano}
            alCancelar={casa.cancelarPrimerPlano}
          />
        )}
        {/* la receta: fuera de .mundo, a luz normal aunque la lámpara esté apagada */}
        {receta && (
          <Receta
            key={`${receta.objeto}:${receta.accion.anim}`}
            accion={receta.accion}
            alTerminar={casa.terminarPrimerPlano}
            alCancelar={casa.cancelarPrimerPlano}
            alEscuchar={casa.escuchar}
          />
        )}
        {/* el refri por fuera: la puerta con sus imanes y fotos */}
        {casa.puerta && (
          <PuertaRefri
            estado={estado}
            cara={cara}
            globo={globo}
            alTocar={(f) => casa.tocarPuerta(f).catch(registrarFallo)}
            alSalir={casa.salirPuerta}
          />
        )}
        {/* el refri por dentro: también fuera de .mundo, a luz normal aunque la lámpara esté apagada */}
        {casa.refri && (
          <Refri
            estado={estado}
            cara={cara}
            globo={globo}
            alTocar={(id) => casa.tocarComida(id).catch(registrarFallo)}
            alElegir={casa.elegirRefri}
            alCerrar={() => casa.elegirRefri(null)}
          />
        )}
        </>
        )}
      </div>
      </div>

      <Tarjetas
        capa={capa}
        anotado={anotado}
        formulario={formulario}
        alSeguir={() => {
          // después del método, la invitación a dejar el correo
          casa.cerrarQuiz();
          setPronto(true);
        }}
        alCerrar={() => {
          setPronto(false);
          setSalida(false);
        }}
      />
    </div>
  );
}
