/**
 * Textos de la landing. 小牛 habla solo en chino, siempre con pinyin y subtítulo en español
 * (spec 2026-12-07-landing-nueva §5, tabla "Textos de 小牛"; la dueña los aprueba).
 */

/** Una frase de 小牛. `id` es también el nombre de su audio (`/audio/landing/<id>.mp3`). */
export type Frase = { id: string; zh: string; py: string; es: string };

export const TEXTOS = {
  portada: {
    antes: "En los videos conoces palabras.",
    /** El titular grande: "Aquí vives el chino.", con *vives* en bermellón. */
    titular: { antes: "Aquí", enfasis: "vives", despues: "el chino." },
    /** La bajada nombra a 小牛 en chino: va partida para marcar ese tramo como chino. */
    bajada: { antes: "Entra a la casa de", nombre: "小牛", despues: ", toca todo y escúchalo en chino." },
    boton: "Entrar a la casa",
    contador: "aprendiendo con nosotros",
    globo: {
      id: "portada-bienvenida",
      zh: "欢迎来我家！",
      py: "Huānyíng lái wǒ jiā!",
      es: "¡Te doy la bienvenida a mi casa!",
    } satisfies Frase,
  },
  sobre: [
    {
      id: "sobre-profe",
      zh: "你好！我是小牛，你的中文老师。",
      py: "Nǐ hǎo! Wǒ shì Xiǎo Niú, nǐ de Zhōngwén lǎoshī.",
      es: "¡Hola! Soy 小牛, tu profe de chino.",
    },
    {
      id: "sobre-solo-chino",
      zh: "我只说中文。看图，你就懂！",
      py: "Wǒ zhǐ shuō Zhōngwén. Kàn tú, nǐ jiù dǒng!",
      es: "Solo hablo chino. ¡Mira el dibujo y me entiendes!",
    },
    {
      id: "sobre-repaso",
      zh: "别担心，我帮你复习。",
      py: "Bié dānxīn, wǒ bāng nǐ fùxí.",
      es: "No te preocupes: yo te ayudo a repasar.",
    },
  ] satisfies Frase[],
  /** "Lo que vas a hacer": ejercicios reales de la casa y del puzzle (palabras de sus datos). */
  haras: {
    titulo: "Lo que vas a hacer",
    bajada: "Así se ve un rato en la casa de la vaca.",
    objeto: { accion: "Toca un objeto y escúchalo", zh: "沙发", py: "shāfā", es: "sofá" },
    frase: {
      accion: "Arma frases con piezas",
      piezas: [
        { zh: "我", py: "wǒ", es: "yo" },
        { zh: "吃", py: "chī", es: "comer" },
        { zh: "苹果", py: "píngguǒ", es: "manzana" },
      ],
      es: "Como manzana.",
    },
    suma: {
      accion: "Descubre por qué se dice así",
      piezas: [
        { zh: "冰", es: "hielo" },
        { zh: "箱", es: "caja" },
      ],
      zh: "冰箱",
      py: "bīngxiāng",
      es: "refrigerador",
    },
    gratis: { accion: "Reconoce palabras que ya sabes", zh: "咖啡", py: "kāfēi", es: "café", nota: "Suena a café: ya la sabes." },
  },
  inmersion: {
    titulo: "Inmersión",
    hanzi: "浸",
    texto: "Entras a una casa donde todo está en chino. Tocas las cosas, las escuchas y repites jugando, sin traducir en tu cabeza.",
    ahora: "Hoy empiezas en el living; la cocina se abre jugando. Pronto, el resto de la casa.",
    boton: "Pruébalo",
  },
  logica: {
    titulo: "Lógica",
    hanzi: "理",
    texto: "El chino tiene lógica: muchas palabras, frases y expresiones se arman con piezas. Cuando ves las piezas, entiendes por qué se dice así.",
    piezas: [
      { zh: "西", es: "oeste" },
      { zh: "红", es: "rojo" },
      { zh: "柿", es: "kaki" },
    ],
    py: "xīhóngshì",
    literal: "kaki rojo del oeste",
    es: "tomate",
    boton: "Pruébalo",
  },
  sobreNiuNiu: {
    titulo: "Sobre Niu Niu",
    texto: "Niu Niu hace chino con la vaca. Creemos que el chino es fácil si lo aprendes con estrategia: lo más útil primero y repasos a tiempo.",
    contador: "aprendiendo con nosotros",
  },
  videos: {
    titulo: "Empieza por los videos",
    texto: "En cada video corto conoces pocas palabras. Después entras a la casa y las vives.",
    todos: "Ver todos los videos",
  },
  final: {
    titulo: "La casa está abierta",
    texto: "Entra, toca algo y escucha cómo suena en chino.",
    boton: "Entrar a la casa",
  },
};
