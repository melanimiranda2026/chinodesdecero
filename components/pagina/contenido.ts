/** Textos de la página (fuera de la casa: español, segunda persona, cercano). */

export type VideoTikTok = { titulo: string; miniatura: string; url: string };
// Cuenta oficial confirmada por la dueña el 4 dic. 2026
export const TIKTOK: { nombre: string; url: string; videos: VideoTikTok[] } = {
  nombre: "chino con la vaca",
  url: "https://www.tiktok.com/@chinoconlavaca",
  videos: [],
};

/** Canal de YouTube (creado el 24 nov. 2026, cuenta chinesebymeli). */
export const YOUTUBE = { url: "https://www.youtube.com/@chinoconlavaca" } as const;

/** El hero de la landing (primera pantalla). El 浸 del subtítulo se dibuja aparte, con su línea de tono 4. */
export const PORTADA = {
  marca: "chino con la vaca",
  h1: "Tus primeras palabras en chino, jugando",
  subtitulo: "Toca, arrastra, escucha y explora con la vaca.",
  confianza: "Gratis · funciona en tu celular",
} as const;

/** Menú de arriba, en todas las páginas. Los íconos son hanzi (浸, 理) o dibujados (video): sin emoji. */
export const MENU = {
  etiqueta: "Principal",
  enlaces: [
    { clave: "inmersion", texto: "Inmersión", href: "/inmersion" },
    { clave: "logica", texto: "Lógica", href: "/logica" },
    { clave: "videos", texto: "Videos", href: "/videos" },
  ],
} as const;
