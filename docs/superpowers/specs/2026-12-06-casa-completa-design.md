# La casa completa (primer mundo) y la vaca con varios trabajos

Fecha: 6 dic. 2026 · Estado: para aprobar

Marcas: **[ella]** = decisión de la dueña. **[propuesta]** = decisión mía, corregible al leer.

Parte de `NIU-NIU.md` (raíz del proyecto) y de la spec del 20 nov. (`2026-11-20-proyecto-chino-con-la-vaca-design.md`), que siguen vigentes salvo donde este documento diga otra cosa. Este documento une cuatro pasos; **cada paso tiene después su propia spec y plan**. Solo el paso 1 queda aquí con detalle suficiente para planificarlo.

---

## 1. Intención

**[ella]** Terminar el primer mundo, **la casa** (living → cocina → baño → dormitorio), antes de la casa de té. El precio de la casa de té se define en el futuro; la preventa espera.
Por qué importa (de `NIU-NIU.md`): la casa gratis es la demostración B2C que debe producir las tres cifras (usuarios, aprendizaje, disposición a pagar) para vender después a colegios y empresas.

## 2. Decisiones

### 2.1 Todos los cuartos funcionan igual [ella]
Todos sobre el motor de cuartos (como el living hoy): objetos para tocar, acciones, fichas que se ganan, reloj solar, "hay que hacerlo todo para pasar". Lo que distingue a cada cuarto son sus **minijuegos**.
- **[propuesta]** Un minijuego es una **pieza del motor**: la ficha del cuarto dice qué minijuego juega cada acción; al terminarlo, la acción se logra y da su ficha. Los gestos que hoy existen (cortar, morder, beber, llenar, girar, frotar) y la receta se convierten en piezas. Un minijuego nuevo se programa una vez y queda para todos los cuartos y lugares (regla: solo cuando un cuarto real lo pide).

### 2.2 El gato que se esconde se elimina [ella]
Sale de la cocina con todo lo suyo (`components/casa/cocina/gato.ts`, sus escondites, el evento `encontrar_gato` deja de emitirse; se conserva en la lista de nombres para no romper datos viejos **[propuesta]**).

### 2.3 Los cuartos
| Cuarto | Historia | Minijuegos [propuesta] |
|---|---|---|
| Living | Ya jugable sobre el motor | Los actuales |
| Cocina | **[ella, 20 nov.]** La vaca dice en un globo 我想吃米饭: cocinar arroz → comer → lavar los platos → beber | Receta, cortar, morder, beber, llenar |
| Baño | **[ella, 20 nov.]** Rutina de noche: ducharse, secarse el pelo, lavarse los dientes, skincare | Frotar, llenar, girar |
| Dormitorio | Acostarse, apagar la luz, dormir, despertar, closet | Vestir a la vaca (nuevo) |

### 2.4 El final de la casa [propuesta, aceptada "por ahora"]
1. La vaca duerme; el reloj solar llega al amanecer. Despierta: **"早安，打工人！"** (meme chino "¡buenos días, trabajador!").
2. Por debajo de la puerta llega un aviso **招聘** zhāopìn ("se busca personal") de **懒懒**, la gata de la casa de té.
3. En el closet hay un delantal de té; la vaca se lo pone.
4. Abre la puerta: **牛牛镇** desde afuera, la casa de té con letrero "pronto" y un botón **"avísame cuando abra"**. Cada toque se mide: es la primera medida de disposición a pagar, sin precio.

### 2.5 La vaca con varios trabajos (marco de todos los mundos que vienen)
- **[ella]** La vaca tiene varios trabajos. **[propuesta]** Es la **斜杠青年** (xiégàng qīngnián, "joven barra", quien tiene varias pegas) de 牛牛镇. Cada lugar pagado es un trabajo; el closet guarda los uniformes (vuelve la idea del 20 nov. de "la ropa elige el mundo").
- **[ella]** Primer trabajo: **mesera en la casa de té**. Lo que importa: **atender clientes** (la persona aprende cómo se hace un pedido en chino) y el **atractivo de los minijuegos de té**.
- **[ella] Clientes con guion (opción A), no IA.** Los vecinos (张阿姨, 小明, 旺财…) tienen personalidad y forma de pedir; sus frases salen del banco de audios y las revisa un nativo. **[propuesta]** Pedidos reales combinables: 一杯奶茶，大杯，半糖，少冰 (té, tamaño, azúcar, hielo). Se gana siempre: si se equivoca, el cliente repite o da una pista. Clientes con IA quedan como idea futura (texto, no voz; quizás para el producto de empresas).
- La casa de té tiene **su propio proyecto**, después de la casa.

## 3. Enfoques considerados
- **A. Un cuarto a la vez, en el orden del recorrido.** Siempre hay algo nuevo publicado; el "¿te acuerdas?" llega al final.
- **B. Primero todas las piezas, después los cuartos.** Descartado: nada visible por mucho tiempo y contra la regla de no construir "por si acaso".
- **C. Como A, pero con el "¿te acuerdas?" primero (elegido [ella]).** La medición de aprendizaje empieza ya con la gente que juega el living publicado. Costo: la cocina nueva se demora un poco.

## 4. Los pasos

| Paso | Qué | Se cumple cuando |
|---|---|---|
| 1 | **"¿Te acuerdas?"** al volver, con las fichas del living, + **panel** de las tres cifras | La pregunta aparece al volver otro día, sus respuestas se guardan con los días transcurridos, y la dueña ve las cifras en `/panel` |
| 2 | **Cocina sobre el motor** + minijuegos como piezas + sin gato | La cocina se juega como el living, con la historia del arroz |
| 3 | **Baño** | Jugable, con su rutina |
| 4 | **Dormitorio + final** | Jugable, con el aviso 招聘, el closet y "avísame cuando abra" |

**Restricción de todos los pasos:** cada audio en mandarín nuevo lo revisa un nativo antes de publicar. **[propuesta]** Agendar a esa persona desde ya: es el cuello de botella de los pasos 2-4.

## 5. Paso 1 en detalle: "¿Te acuerdas?"

**Objetivo:** medir si la persona **reconoce** días después las palabras que ganó (la segunda cifra de `NIU-NIU.md` §3.4: meta > 70 % al día 7).

**Hoy:** las fichas se guardan en `avance.fichas` (`components/casa/avance-validar.ts`) como ids, **sin fecha**. Los eventos van a la tabla `eventos` con nombres de `lib/eventos-nombres.ts`.

**Comportamiento [propuesta]:**
1. **Fecha de cada ficha:** al ganar una ficha se guarda también el día en que se ganó (en el avance, compatible con avances viejos: una ficha sin fecha no entra a la pregunta).
2. **Cuándo aparece:** al abrir la casa, si hay al menos una ficha ganada **en un día anterior** (no hoy) y todavía no se preguntó hoy. Una vez por día como máximo.
3. **Qué ficha:** la que toca según el calendario del canal (1, 3, 7 días; si ninguna cae justo, la más antigua sin preguntar en su tramo). **[propuesta]** Prioridad a la que cumple 7 días, luego 3, luego 1.
4. **La pregunta (reconocimiento, fácil, sin español):** suena el audio de la palabra (del banco, ya revisado) con la línea de tono, y la persona elige entre **3 dibujos** (el correcto y dos de otras fichas que ya tiene o del mismo cuarto). Sin límite de tiempo.
5. **Se gana siempre:** si acierta, celebración breve y la ficha brilla. Si no, se muestra la correcta con su audio otra vez y sigue el juego. Nunca bloquea la entrada.
6. **Se guarda:** evento nuevo `recuerdo_respuesta` con `ficha`, `dias` (días desde que se ganó) y `acierto` (sí/no). Se suma a `NOMBRES_EVENTO`.
7. **Dónde se ve:** antes de entrar al cuarto donde quedó, con el mismo estilo de tarjeta que la ficha de la palabra (es la excepción ya aprobada de texto fuera del chino: aquí basta con el título "¿你还记得吗?" **[propuesta: confirmar con el nativo]**, sin español).

**Panel [ella: "altiro", en el paso 1]:** una página privada `/panel` con las tres cifras de `NIU-NIU.md` §3.4.
- **Quién la ve [propuesta]:** solo la dueña. Entra con el enlace mágico que ya existe (Supabase); la página revisa en el servidor que el correo de la sesión esté en la variable de entorno `PANEL_CORREOS`. Cualquier otra persona ve un "no encontrado". Los datos se leen en el servidor con el service role; nada de esto llega al navegador de otros.
- **Qué muestra [propuesta]**, con selector de período (7 días, 30 días, todo):
  1. **Usuarios:** sesiones distintas (`eventos.sesion`) que hicieron `entrar` y que hicieron `tocar_objeto`; las mismas, por `origen` (de qué video llegan) cuando el evento lo trae. Meta a la vista: 1.000.
  2. **Embudo del living:** entrar → tocar un objeto → living completo (`cuarto_completo`) → dejar correo, con el % que pasa de cada paso al siguiente.
  3. **Aprendizaje:** respuestas de `recuerdo_respuesta` por tramo — "día 1" (1-2 días), "día 3" (3-6), "día 7" (7 o más) — con número de respuestas y % de aciertos. Meta a la vista: > 70 % en el tramo de 7 días.
  4. **Disposición a pagar:** toques de "avísame cuando abra" (llega con el paso 4). Mientras no exista, la tarjeta dice "se mide desde el final de la casa"; como indicio, muestra cuántos dejaron su correo.
- **Honestidad de las cifras [propuesta]:** cada % va junto a su número de casos, y con menos de 30 casos se marca "pocos datos todavía".
- **Sin gráficos elaborados [propuesta]:** tarjetas con números y una tabla; un gráfico solo si hace falta para leer una tendencia.
- La consulta que calcula cada cifra se documenta en `docs/supabase.md`.

**Fuera del paso 1:** palabras de la cocina (llegan cuando la cocina pase al motor), repaso por correo.

## 6. Anti-metas
- Que el "¿te acuerdas?" se sienta como examen o castigo, o bloquee la entrada.
- Español dentro de los cuartos (excepción ya aprobada: la ficha de la palabra).
- Audio en mandarín publicado sin revisión de un nativo.
- Humor que se burle de China; nombres sin revisión de un nativo (ver `NIU-NIU.md` §3.2).
- Recrear un juego de cocina existente: el género sí, su aspecto o nombre no.

## 7. Lo que cambia en `NIU-NIU.md`
- §3.5: la casa completa va antes de la preventa; la preventa espera hasta definir precio. El final de la casa mide "avísame cuando abra".
- §3.2: se suma el marco "la vaca con varios trabajos" y la casa de té como su primer trabajo, con clientes con guion.

## 8. Decisiones mías para revisar al leer
- Minijuegos como piezas del motor.
- `encontrar_gato` queda en la lista de nombres sin emitirse.
- Minijuegos asignados a cada cuarto (tabla 2.3).
- El final con 早安打工人, 招聘 y "avísame cuando abra".
- 斜杠青年 como chiste del marco; pedidos combinables de té.
- Paso 1: fecha por ficha, una pregunta al día, prioridad 7 → 3 → 1 días, 3 dibujos, título 你还记得吗 sin español, evento `recuerdo_respuesta`.
- Panel: `/panel` solo para correos en `PANEL_CORREOS`, tramos 1-2 / 3-6 / 7+ días, "pocos datos" bajo 30 casos, tarjetas y tabla sin gráficos.
- Agendar al nativo desde ya.
