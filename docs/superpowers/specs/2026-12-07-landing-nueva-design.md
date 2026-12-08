# Landing nueva: Inmersión + Lógica, con 小牛 como profe

Fecha: 7 dic. 2026. Estado: listo para aprobación de la dueña (revisado por un constructor).
Bocetos y referencias: `../../../../marca/landing-bocetos/` (v1 tres opciones, v2 disposición A en dos ambientes, v3 referencias).

## 1. Por qué

La gente llega desde un TikTok de la vaca. Los videos son la superficie (una palabra suelta); la web es lo de fondo (donde se aprende de verdad). La landing tiene que hacer entender eso en segundos y llevar a jugar.

Hoy la landing es el juego de la casa embebido, más el contador y el correo; el método vive en `/sobre`. Tampoco usa la paleta de marca aprobada (`marca/paleta.md`): fondo lavanda, botones lavanda, sin bermellón.

## 2. Metas, no-metas, anti-metas

**Metas**
- Quien llega entiende qué es y que la web le da más que los videos, y entra a jugar.
- Se ven las dos formas de aprender: **Inmersión 浸** (vivir el chino) y **Lógica 理** (entender cómo se arman palabras, frases y expresiones, y que su significado es lógico).
- 小牛 se presenta como la profe ("Sobre Niu Niu"), hablando en chino con subtítulo.
- La paleta de marca en toda la web.
- Rápida en el celular.

**No-metas**
- Precios, planes o "casa del té" (llega después).
- Cambiar el juego de la casa o el puzzle por dentro (solo cambian de dirección y de colores).
- Dibujos nuevos de la dueña: la primera versión usa el arte que ya existe (casa, vaca); la escena dibujada por ella reemplaza después.

**Anti-metas (sería un fracaso aunque funcione)**
- Que parezca una plantilla de app (lista de funciones iguales con ícono, "No. 1", banco de imágenes).
- Que la vaca hable español (rompe el personaje de TikTok).
- Prometer de más ("aprende chino en TikTok", "entiendes"): la promesa honesta de `CLAUDE.md` rige.
- Romper lo que ya funciona: el inicio de sesión por correo, el avance guardado, el panel y su conteo por origen.

## 3. Enfoques considerados

1. **Rehacer la landing dentro de la web actual (elegido).** Landing nueva en `/`, casa en `/inmersion`, puzzle en `/logica`, `/sobre` redirige a `/`. Paleta en toda la web. Reusa contador, correo y videos; se publica como siempre.
2. Diseñarla completa en Figma y después programarla: más control manual, el doble de trabajo. Queda para la escena dibujada por la dueña.
3. Landing como sitio aparte: descartado (duplica trabajo, rompe la continuidad).

## 4. Decisiones de la dueña

- Disposición de la primera pantalla: **A** (promesa → casa con 小牛 → un botón → contador).
- Ambiente visual: **cuaderno de caligrafía** (papel con la cuadrícula 田字格 que se desvanece bajo el titular).
- Menú: **Inmersión, Lógica, Videos**. "Sobre nosotros" deja de ser página: se cuenta en la landing.
- 小牛 habla en **chino con pinyin y subtítulo en español** (opción A). Se presenta como 小牛 (no "Niu Niu"); la sección se llama "Sobre Niu Niu".
- Lógica = cómo se arman palabras, frases y expresiones, y que el significado es lógico (西红柿 = oeste · rojo · kaki).
- Herramientas: referencias recorridas (Brilliant, Duolingo, HelloChinese, Busuu); skills `frontend-design` y `web-design-guidelines` instaladas.

## 5. La página, de arriba abajo

Celular primero (360 px); en escritorio la misma secuencia, más ancha.

1. **Menú.** Sello 牛 en bermellón + "chino con la vaca". En celular, ☰ con Inmersión / Lógica / Videos; en escritorio, los tres a la vista.
2. **Primera pantalla (disposición A, cuaderno).**
   - Titular en dos niveles: "En los videos conoces palabras." (chico) / "Aquí **vives** el chino." (grande, *vives* en bermellón).
   - Bajada de una línea: entrar a la casa de 小牛, tocar y escuchar.
   - Escena: la casa (imagen, no el juego) y 小牛 sentada con su globo: 欢迎来我家！ / Huānyíng lái wǒ jiā! / ¡Bienvenido a mi casa! Con botón 🔊 (dibujado) que reproduce el audio.
   - Un botón: "Entrar a la casa →" (bermellón) → `/inmersion`.
   - Contador: "2.029 aprendiendo con nosotros" (número en vivo de `contarAprendiendo`).
   - Tiene que caber todo en la primera pantalla del celular; abajo se asoma la sección siguiente.
3. **Lo que vas a hacer.** Una fila de tarjetas con ejercicios reales (objetos de la casa con su palabra, una pieza del puzzle, un 西红柿 desarmado), como la fila de Brilliant. Se desliza en el celular.
4. **Inmersión 浸.** Promesa (vivir el chino sin traducción: tocar, escuchar, repetir jugando) + imagen de un cuarto + "Pruébalo →" a `/inmersion`.
5. **Lógica 理.** Promesa (por qué el chino dice lo que dice: palabras, frases y expresiones que se arman con piezas) + un ejemplo animado chico (西红柿 → oeste · rojo · kaki → tomate) + "Pruébalo →" a `/logica`.
6. **Sobre Niu Niu.** 小牛 se presenta en chino con subtítulo, en 2 o 3 globos (soy tu profe de chino; solo te hablo en chino, pero con dibujos me entiendes; repasamos por ti). Junto al contador grande.
7. **Videos: la puerta de entrada.** Los videos son el primer paso; enlaces a TikTok y YouTube y a `/videos`.
8. **Final.** El mismo botón "Entrar a la casa" + el formulario del correo (el `Pie` actual).

**Nativo (decisión de la dueña, 7 dic.):** la landing se publica con el texto en chino; los botones 🔊 aparecen recién cuando el nativo apruebe cada audio (generado con la voz de la vaca y medido como siempre). Sin audio aprobado, el globo se muestra sin botón.

**Textos de 小牛 (borrador, la dueña los aprueba):**

| Dónde | Chino | Pinyin | Español |
|---|---|---|---|
| Portada | 欢迎来我家！ | Huānyíng lái wǒ jiā! | ¡Te doy la bienvenida a mi casa! |
| Sobre Niu Niu 1 | 你好！我是小牛，你的中文老师。 | Nǐ hǎo! Wǒ shì Xiǎo Niú, nǐ de Zhōngwén lǎoshī. | ¡Hola! Soy 小牛, tu profe de chino. |
| Sobre Niu Niu 2 | 我只说中文。看图，你就懂！ | Wǒ zhǐ shuō Zhōngwén. Kàn tú, nǐ jiù dǒng! | Solo hablo chino. ¡Mira el dibujo y me entiendes! |
| Sobre Niu Niu 3 | 别担心，我帮你复习。 | Bié dānxīn, wǒ bāng nǐ fùxí. | No te preocupes: yo te ayudo a repasar. |

## 6. Restricciones que no se pueden romper

- **Enlace mágico:** `/auth/callback` hoy redirige a `/?bienvenida=1` y `/?enlace=fallo`, y quien los lee es la casa. Con la casa en `/inmersion`, el callback debe redirigir a `/inmersion?bienvenida=1` y `/inmersion?enlace=fallo`.
- **Origen de la visita (panel):** el `?v=` viene en el enlace a la landing, pero `entrar` se registra en la casa, donde el referente ya será la propia web ("directo"). La landing debe guardar el origen al llegar (sessionStorage) y la casa usarlo al registrar `entrar`.
- **Direcciones viejas:** `/sobre` → `/` y `/puzzle` → `/logica` con redirección permanente; `/?bienvenida=1` y `/?enlace=fallo` (enlaces ya enviados) → `/inmersion` con su parámetro.
- **`?yo=1`** sigue funcionando en cualquier página (ya lo hace).
- **Velocidad:** la landing no carga el juego; la primera pantalla usa imágenes livianas. Meta: mostrar contenido en menos de ~2,5 s en celular.
- **Paleta:** solo los colores de `marca/paleta.md`; un solo café `#44120A`; los colores de tono (`--t1`…`--t5`) no cambian. Texto papel sobre bermellón y chocolate sobre bermellón con contraste WCAG AA (si no alcanza, oscurecer el bermellón y anotarlo en `marca/paleta.md`).
- **Fuentes:** Nunito (texto), Xiaolai (hanzi; regenerar el subconjunto con los caracteres nuevos), Silkscreen solo si se usa.
- **Enfoque de ventas y promesa honesta** de `CLAUDE.md`: beneficio, no dato; "reconoces", no "entiendes"; nada de "aprende chino en TikTok".
- **Accesibilidad:** foco visible, `prefers-reduced-motion` respetado, botones de al menos 44 px.

## 6b. Respuestas a la revisión del constructor (decisiones de Claude, la dueña puede corregirlas)

- **Arte de la portada:** la casa es `public/arte/casa/casa_entera.svg` (ya incluye el suelo verde) y 小牛 es `public/vaca/vaca_sentada.webp`. No se arma nada nuevo; la escena dibujada por la dueña reemplaza después.
- **Origen de la visita:** cualquier página, al abrirse, guarda `origenDe(url, referente)` en sessionStorage `cdc.origen` solo si aún no existe en esa pestaña. La casa, al registrar `entrar`, usa `cdc.origen` si existe y si no `origenDe(...)` como hoy. Dura lo que la pestaña (igual que la sesión de eventos).
- **Redirecciones:** `/sobre` → `/` y `/puzzle` → `/logica` permanentes (308); `/?bienvenida=1` y `/?enlace=fallo` → `/inmersion` con su parámetro, temporales (307), en `next.config` con `has`. El callback redirige directo a `/inmersion?...`.
- **Componentes viejos:** `Portada` se convierte en la página `/inmersion`; `Sobre.tsx`, `Metodo.tsx` y `app/sobre` se borran. Las pruebas (unitarias y e2e) que abren la casa en `/` pasan a `/inmersion`; las de `/puzzle` a `/logica`. `/videos` queda igual, con el menú nuevo.
- **Bermellón:** sobre bermellón va solo texto papel (≈4,9:1, pasa AA). Chocolate nunca sobre bermellón. No se cambia el hex.
- **Contador:** si `total` es 0 se oculta, en la portada y en "Sobre Niu Niu" (como hoy).
- **Alcance de la paleta:** los tokens de `globals.css` y todo color de interfaz que hoy sea lavanda o el café viejo (`#4E2414`, `--m-tinta`, `--m-cacao`), en todas las páginas: menú, botones, casa (marcos, barras, tarjetas), puzzle, videos y panel. No se toca el arte de los cuartos ni los colores de tono.
- **Textos de "Sobre Niu Niu":** Claude los redacta (chino corto, HSK 1-2) y la dueña los aprueba antes de construir.

## 7. Lo que decide quien construye

- Dirección exacta del archivo de cada sección y cómo se reparte el CSS.
- El detalle del movimiento (uno solo, bien hecho; probablemente el ejemplo de Lógica).
- Qué ejercicios muestra la fila de "lo que vas a hacer" (con palabras que ya existen en la casa y el puzzle).
- Cómo se ve la página en escritorio, siguiendo la misma secuencia.
- Textos finales en español a partir de los de este documento (la dueña los aprueba).

## 8. Fuera de esta etapa

- Escena de portada dibujada por la dueña (Krita) y diseño editable en Figma.
- Testimonios reales (cuando haya comentarios para citar).
- Prueba de 5 segundos con 5 personas, apenas esté publicada.
