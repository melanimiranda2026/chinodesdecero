# Landing nueva Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar la landing por una página que explica la web (Inmersión 浸 + Lógica 理, 小牛 como profe) y lleva a jugar; mover la casa a `/inmersion` y el puzzle a `/logica`; aplicar la paleta de marca en toda la web.

**Architecture:** La landing es un Server Component en `app/page.tsx` armado con secciones en `components/landing/`; los textos viven en `components/landing/textos.ts`. La casa (hoy `Portada`) se monta en `app/inmersion/page.tsx`; el puzzle en `app/logica/page.tsx`. Redirecciones en `next.config.ts`. Los colores salen solo de tokens en `app/globals.css`.

**Tech Stack:** Next.js 15 (app router), React 19, CSS Modules, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-landing-nueva-design.md` (leer §5, §6 y §6b). Bocetos: `../marca/landing-bocetos/v2-disposicion-a-cuaderno-y-mantel.html` (ambiente 1, "cuaderno").

## Global Constraints

- Colores solo de `../marca/paleta.md`: chocolate `#44120A`, papel `#FFF6EA`, crema `#F7D7B3`, crema clara `#FCEBD6`, bermellón `#C2412D`, jade `#258574`, matcha `#B7B666`, matcha oscuro `#919146`, menta `#58AD92`, lavanda `#B7A6DA`, lavanda oscura `#7E62B8`, naranja `#E59D45`, naranja clara `#F2C08A`. Un solo café: `#44120A`. Prohibidos en interfaz: `#4E2414`, `#5D321B`, `#D6CBEC`.
- Los colores de tono `--t1`…`--t5` y `video/src/tonos.ts` no cambian. El arte de los cuartos no se toca.
- Sobre bermellón solo texto papel. Nunca chocolate sobre bermellón.
- 小牛 habla solo en chino, siempre con pinyin y subtítulo en español. Se llama 小牛 (no "Niu Niu"); la sección se titula "Sobre Niu Niu".
- Un botón 🔊 solo aparece si el id de su audio está en `AUDIOS_APROBADOS` (hoy vacío): nada de audio sin revisión de nativo.
- Promesa honesta (`../CLAUDE.md`): "reconoces", no "entiendes" lo que dice un video; nunca "aprende chino en TikTok"; sin números sin fuente.
- Español en segunda persona, cercano, neutro en género cuando se pueda.
- Fuentes: Nunito (`--f-texto`), Xiaolai (`--f-hanzi`, regenerar con `npm run fuente` si se agregan hanzi).
- Accesibilidad: foco visible, `prefers-reduced-motion` respetado, objetivos táctiles ≥ 44 px, sin scroll horizontal a 360 px.
- Nunca `git add -A` ni `git add .`: la dueña tiene archivos sin seguimiento (README-chinodesdecero.md, arte-krita/…, inspo/). Agregar archivos por nombre.

## Review Focus

1. Quien llega con `?v=video` a `/` y entra a la casa desde el botón: `entrar` debe registrar `origen: "video"`, no "directo" (Task 3 lo prueba).
2. Un enlace mágico viejo `/?bienvenida=1` o nuevo `/inmersion?bienvenida=1` debe mostrar la bienvenida de la casa (Task 2 prueba el callback; Task 6 la redirección en e2e).
3. Contador en 0: ni la portada ni "Sobre Niu Niu" muestran "0 aprendiendo" (Task 4 y 5).
4. Celular de 360 × 740: titular, escena, botón y contador caben sin bajar y sin scroll horizontal (Task 6, e2e).
5. Sin JavaScript de juego en `/`: la landing no importa `Casa` (Task 4 lo prueba leyendo el archivo).

---

### Task 1: Paleta de marca en toda la web

**Files:**
- Modify: `app/globals.css` (tokens), `components/casa/paleta.ts` (si declara `#4e2414`/`#5d321b`), y todo `*.module.css` que use los colores prohibidos o `--m-tinta`, `--m-cacao`, `--fondo` lavanda o `--boton` lavanda (hoy: `components/pagina/{portada,pagina}.module.css`, `components/videos/videos.module.css`, `components/puzzle/Puzzle.module.css`, `components/casa/**/*.module.css`).
- Test: `tests/marca/paleta.test.ts`

**Interfaces:**
- Produces: tokens en `:root`: `--tinta: #44120a`, `--papel: #fff6ea`, `--fondo: #fff6ea`, `--boton: #c2412d` (texto `--papel`), `--boton-osc: #a3331f` (solo para el borde/sombra inferior del botón), `--foco: #258574`, `--berm: #c2412d`, más los `--m-*` de la paleta (sin `--m-tinta` ni `--m-cacao`). Las tareas siguientes usan solo estos tokens.

- [ ] **Step 1: Write the failing test** `tests/marca/paleta.test.ts`:
  - `test("ningún CSS usa los cafés viejos ni la lavanda de fondo")`: recorre `app/**/*.css` y `components/**/*.css`; ninguno contiene (sin distinguir mayúsculas) `#4e2414`, `#5d321b`, `#d6cbec`, `--m-tinta`, `--m-cacao`.
  - `test("papel sobre bermellón pasa WCAG AA")`: contraste de `#fff6ea` sobre `#c2412d` ≥ 4.5 (fórmula de luminancia relativa WCAG 2.1).
  - `test("los tokens principales")`: `globals.css` contiene `--boton: #c2412d` y `--tinta: #44120a`.
- [ ] **Step 2:** `npx vitest run tests/marca/paleta.test.ts` → FAIL (encuentra `#4e2414` / `--m-tinta`).
- [ ] **Step 3:** Cambiar tokens y reemplazar usos: `--m-tinta` y `--m-cacao` → `--tinta`; lavanda de fondo de página → `--fondo` (papel). El papel de pared con lunares lavanda (`.papel-mural`) pasa a papel liso. Botones que eran lavanda oscura → `--boton` con texto `--papel`. Dentro de la casa, los marcos y barras que eran lavanda pasan a crema/chocolate; la lavanda queda solo como acento puntual.
- [ ] **Step 4:** `npx vitest run` → todo PASS; `npm run lint` limpio.
- [ ] **Step 5: Commit** (archivos por nombre): `feat(marca): paleta de marca (bermellón y un solo café) en toda la web`.

### Task 2: Rutas: /inmersion, /logica, redirecciones, menú

**Files:**
- Create: `app/inmersion/page.tsx` (hoy `app/page.tsx`: `Portada` + contador + `Pie`), `app/logica/page.tsx` (hoy `app/puzzle/page.tsx`, título "Lógica · Chino con la vaca").
- Delete: `app/puzzle/page.tsx`, `app/sobre/page.tsx`, `components/pagina/Sobre.tsx`, `components/pagina/Metodo.tsx`, y `METODO`/`SOBRE` de `components/pagina/contenido.ts`.
- Modify: `next.config.ts`, `app/auth/callback/route.ts`, `app/baja/route.ts` ("Volver a la casa" → `/inmersion`), `components/pagina/contenido.ts` (`MENU`), `components/pagina/Menu.tsx` + `menu.module.css`, `components/pagina/Pie.tsx` (quitar "Método Jìn" y `/sobre`), `components/puzzle/Puzzle.tsx` (los "volver" siguen a `/`).
- Test: `tests/pagina/menu.test.tsx`, `tests/pagina/redirecciones.test.ts`, `tests/api/callback.test.ts`, `tests/pagina/secciones.test.tsx` (quitar Metodo/Sobre), `app/page.tsx` temporal (ver Step 3).

**Interfaces:**
- Produces: rutas `/inmersion` y `/logica`; `MENU.enlaces` = `[{clave:"inmersion",texto:"Inmersión",href:"/inmersion"},{clave:"logica",texto:"Lógica",href:"/logica"},{clave:"videos",texto:"Videos",href:"/videos"}]` (con `icono` dibujado o hanzi: 浸, 理, y un ícono de video SVG; sin emoji).

- [ ] **Step 1: Write the failing tests**
  - `menu.test.tsx`: los href del menú son `["/", "/inmersion", "/logica", "/videos"]` (el primero es la marca); el botón ☰ (`aria-label="Menú"`, `aria-expanded`) abre y cierra la lista en pantallas angostas (probar el atributo, no el CSS).
  - `redirecciones.test.ts`: importa `next.config` y espera en `await redirects()`: `{source:"/sobre",destination:"/",permanent:true}`, `{source:"/puzzle",destination:"/logica",permanent:true}`, y dos reglas con `source:"/"`, `has:[{type:"query",key:"bienvenida"}]` → `/inmersion?bienvenida=:bienvenida` y `key:"enlace"` → `/inmersion?enlace=:enlace`, ambas `permanent:false`.
  - `callback.test.ts`: los casos que hoy esperan `/?bienvenida=1` y `/?enlace=fallo` esperan `/inmersion?bienvenida=1` y `/inmersion?enlace=fallo`.
- [ ] **Step 2:** correr esos tres archivos → FAIL.
- [ ] **Step 3:** Implementar. Mientras la landing no exista (Task 4), `app/page.tsx` queda como un placeholder mínimo que enlaza a `/inmersion` (Task 4 lo reemplaza). Mover las pruebas de `Portada` que dependan de la ruta (no del componente) a `/inmersion`.
- [ ] **Step 4:** `npx vitest run` → PASS; `npm run lint`; `npx tsc --noEmit`.
- [ ] **Step 5: Commit:** `feat(rutas): la casa en /inmersion, el puzzle en /logica, menú nuevo y redirecciones`.

### Task 3: El origen de la visita sobrevive hasta la casa

**Files:**
- Modify: `components/casa/origen.ts`, `components/casa/MarcaDuena.tsx` (renombrar a `components/casa/AlAbrir.tsx`, que también guarda el origen; actualizar `app/layout.tsx` y su prueba), `components/casa/Casa.tsx:530`.
- Test: `tests/casa/origen.test.ts`, `tests/casa/MarcaDuena.test.tsx` → `tests/casa/AlAbrir.test.tsx`

**Interfaces:**
- Produces: `guardarOrigen(url: string, referente: string): void` (escribe `sessionStorage["cdc.origen"] = origenDe(url, referente)` solo si no existe; nunca lanza) y `origenGuardado(url: string, referente: string): string` (devuelve `cdc.origen` si existe, si no `origenDe(url, referente)`).

- [ ] **Step 1: Write the failing tests**
  - `guardarOrigen` con `https://www.chinoconlavaca.com/?v=radicales-boca` guarda `"radicales-boca"`; una segunda llamada con otra URL no lo pisa.
  - `origenGuardado("https://www.chinoconlavaca.com/inmersion", "https://www.chinoconlavaca.com/")` devuelve `"radicales-boca"` si se guardó antes, y `"directo"` si no.
  - Con `sessionStorage` que lanza, ambas no lanzan (`origenGuardado` cae a `origenDe`).
  - `AlAbrir` montado en `/?v=abc` deja `cdc.origen = "abc"` y sigue aplicando `?yo=1`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3:** Implementar; en `Casa.tsx` usar `origenGuardado(window.location.href, document.referrer)`.
- [ ] **Step 4:** `npx vitest run` → PASS.
- [ ] **Step 5: Commit:** `feat(panel): el origen de la visita se guarda al llegar y lo usa la casa`.

### Task 4: Landing: primera pantalla y globo de 小牛

**Files:**
- Create: `components/landing/textos.ts`, `components/landing/Globo.tsx` + `Globo.module.css`, `components/landing/Portada.tsx` + `landing.module.css`, `components/landing/audios.ts`.
- Modify: `app/page.tsx`.
- Test: `tests/landing/Portada.test.tsx`, `tests/landing/Globo.test.tsx`

**Interfaces:**
- Consumes: `contarAprendiendo()` de `@/lib/aprendiendo`; tokens de Task 1.
- Produces: `type Frase = { id: string; zh: string; py: string; es: string }`; `Globo({ frase }: { frase: Frase })`; `AUDIOS_APROBADOS: ReadonlySet<string>` (vacío) en `audios.ts`; `TEXTOS` en `textos.ts` con `portada` y las frases de `sobre` (las 4 de la tabla del spec §5, exactas).

- [ ] **Step 1: Write the failing tests**
  - Globo: muestra `zh` (con `lang="zh-Hans"`), `py` y `es`; sin botón de audio si `frase.id` no está en `AUDIOS_APROBADOS`; con el id agregado (mock del módulo) muestra un botón con `aria-label` "Escuchar" que llama a `decir` de `@/components/casa/audio/voz`.
  - Portada: un solo `h1` con "Aquí vives el chino."; un enlace "Entrar a la casa" a `/inmersion`; el globo con 欢迎来我家！; con `total = 2029` muestra "2.029" y "aprendiendo con nosotros"; con `total = 0` no muestra el contador.
  - `app/page.tsx` no importa `@/components/casa/Casa` ni `@/components/pagina/Portada` (leer el archivo y buscar el import).
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3:** Implementar según el boceto v2 ambiente 1 (cuaderno): cuadrícula 田字格 en crema detrás del titular, desvaneciéndose (pseudo-elemento con máscara, sin desvanecer el texto); escena con `public/arte/casa/casa_entera.svg` y `public/vaca/vaca_sentada.webp` vía `next/image` con `priority`; botón bermellón de 58 px de alto. Al final de la primera pantalla se asoma la sección siguiente.
- [ ] **Step 4:** `npx vitest run` → PASS; `npm run lint`.
- [ ] **Step 5: Commit:** `feat(landing): primera pantalla con 小牛 y la casa`.

### Task 5: Landing: el resto de las secciones

**Files:**
- Create: `components/landing/{LoQueHaras,Inmersion,Logica,SobreNiuNiu,Videos,Final}.tsx` (LoQueHaras = "lo que vas a hacer"), con su CSS en `landing.module.css`.
- Modify: `app/page.tsx`, `components/landing/textos.ts`.
- Test: `tests/landing/secciones.test.tsx`

**Interfaces:**
- Consumes: `Globo`, `TEXTOS`, `contarAprendiendo`, `Pie` de `@/components/pagina/Pie`, `TIKTOK`/`YOUTUBE` de `@/components/pagina/contenido`.

- [ ] **Step 1: Write the failing tests** (`secciones.test.tsx`):
  - "Lo que vas a hacer": al menos 3 ejemplos reales, cada uno con hanzi y español (usar palabras que existan en la casa o el puzzle, p. ej. 沙发 sofá, 我吃苹果 por piezas, 西红柿 = 西 oeste · 红 rojo · 柿 kaki → tomate).
  - Inmersión: heading que contiene "Inmersión" y 浸; enlace "Pruébalo" a `/inmersion`.
  - Lógica: heading con "Lógica" y 理; muestra 西红柿 desarmado en 西 · 红 · 柿 con "oeste", "rojo", "kaki" y "tomate"; enlace "Pruébalo" a `/logica`.
  - Sobre Niu Niu: heading "Sobre Niu Niu"; las 3 frases de `TEXTOS.sobre` en globos; contador grande si `total > 0`, nada si 0.
  - Videos: enlaces a `TIKTOK.url` y `YOUTUBE.url` (`target="_blank"`, `rel` con `noopener`) y a `/videos`.
  - Final: otro "Entrar a la casa" a `/inmersion` y el formulario del correo (`Pie`).
  - La página tiene exactamente un `h1`.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3:** Implementar. Un solo movimiento de autor en toda la página: en Lógica, 西红柿 se separa en sus piezas cuando entra a la vista (IntersectionObserver), quieto con `prefers-reduced-motion`. Nada de tarjetas iguales con ícono como estructura; Inmersión y Lógica son bloques grandes de distinto tratamiento (Inmersión en jade con texto papel, Lógica en papel con piezas en crema). "Lo que vas a hacer" se desliza horizontal en celular (`scroll-snap`).
- [ ] **Step 4:** `npx vitest run` → PASS; `npm run lint`; `npx tsc --noEmit`.
- [ ] **Step 5: Commit:** `feat(landing): Inmersión, Lógica, Sobre Niu Niu, videos y cierre`.

### Task 6: Fuente, e2e y revisión visual

**Files:**
- Modify: `app/fuentes/xiaolai-hanzi.woff2`, `app/fuentes/xiaolai-caracteres.txt` (vía `npm run fuente`), `e2e/smoke.spec.ts`.

- [ ] **Step 1:** `npm run fuente`; `npx vitest run tests/fuente-hanzi.test.ts` → PASS.
- [ ] **Step 2: e2e** en `e2e/smoke.spec.ts`: `abrirCasa` abre `/inmersion`; nuevos casos: (a) en 360 × 740, `/` muestra el h1, el enlace "Entrar a la casa" y el contador dentro de la ventana inicial, sin scroll horizontal; (b) `/?bienvenida=1` termina en `/inmersion?bienvenida=1`; (c) `/sobre` → `/` y `/puzzle` → `/logica`; (d) clic en "Entrar a la casa" lleva a `/inmersion` y la casa muestra el Play.
- [ ] **Step 3:** `npm run e2e` → PASS.
- [ ] **Step 4:** Revisión visual con el navegador a 360, 768 y 1280 px (`npm run dev`): comparar con el boceto v2 (cuaderno); aplicar la skill `web-design-guidelines` a `app/page.tsx` y `components/landing/`; corregir lo que encuentre.
- [ ] **Step 5: Commit:** `test(landing): e2e de la landing, redirecciones y fuente con los hanzi nuevos`.
