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
      es: "Tranquilo: yo te ayudo a repasar.",
    },
  ] satisfies Frase[],
};
