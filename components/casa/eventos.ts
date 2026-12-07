import { NOMBRES_EVENTO, type NombreEvento } from "@/lib/eventos-nombres";

interface Evento {
  nombre: NombreEvento;
  datos?: Record<string, unknown>;
}

const MAX_LOTE = 50;
const CADA_MS = 5000;
const validos = new Set<string>(NOMBRES_EVENTO);

let cola: Evento[] = [];
let temporizador: ReturnType<typeof setInterval> | null = null;
let escuchando = false;

const CLAVE_DUENA = "cdc.duena";

/**
 * Lee `?yo=1` (marca este navegador como de la dueña) o `?yo=0` (quita la marca) y dice si está marcado.
 * Un navegador marcado no envía eventos, para que sus pruebas no cuenten en el panel.
 */
export function esDuena(): boolean {
  try {
    const yo = new URLSearchParams(window.location.search).get("yo");
    if (yo === "1") localStorage.setItem(CLAVE_DUENA, "1");
    else if (yo === "0") localStorage.removeItem(CLAVE_DUENA);
    return localStorage.getItem(CLAVE_DUENA) === "1";
  } catch {
    return false;
  }
}

function sesion(): string {
  try {
    let s = sessionStorage.getItem("cdc.sesion");
    if (!s) {
      s = globalThis.crypto?.randomUUID?.() ?? `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem("cdc.sesion", s);
    }
    return s;
  } catch {
    return "sin-sesion";
  }
}

/** Envía lo que haya en la cola. Con `salida` (pagehide) usa sendBeacon. Nunca lanza. */
export function enviarEventos(salida = false): void {
  while (cola.length) {
    const lote = cola.splice(0, MAX_LOTE);
    const cuerpo = JSON.stringify({ sesion: sesion(), eventos: lote });
    try {
      if (salida && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon("/api/eventos", new Blob([cuerpo], { type: "application/json" }));
      } else {
        void fetch("/api/eventos", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: cuerpo,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* los eventos son accesorios: se pierden sin ruido */
    }
  }
}

/** Junta el evento en la cola; sale cada 5 s o al cerrar la página. Nunca incluir el correo en `datos`. */
export function registrar(nombre: NombreEvento, datos?: object): void {
  try {
    if (!validos.has(nombre)) return;
    if (typeof window !== "undefined" && esDuena()) return;
    cola.push(datos ? { nombre, datos: datos as Record<string, unknown> } : { nombre });
    if (typeof window === "undefined") return;
    if (!escuchando) {
      escuchando = true;
      window.addEventListener("pagehide", () => enviarEventos(true));
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") enviarEventos(true);
      });
    }
    temporizador ??= setInterval(() => enviarEventos(), CADA_MS);
    if (cola.length >= MAX_LOTE) enviarEventos();
  } catch {
    /* nada */
  }
}

/** Solo para pruebas. */
export function reiniciarEventos(): void {
  cola = [];
  if (temporizador) clearInterval(temporizador);
  temporizador = null;
}
