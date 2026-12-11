# Cocina de granja (primera vuelta) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redibujar el cuarto de la cocina como cocina de casa de campo "Granero rojo", con texturas de madera, paja y cuero y grano de crayón, sin mover nada del juego.

**Architecture:** El cuarto lo genera `cuarto()` en `scripts/arte-iso.ts` con las primitivas de `scripts/iso/dibujo.ts`. Se agrega un módulo nuevo `scripts/iso/granja.ts` con los colores de la granja (solo paleta), las texturas como `<pattern>`/`<filter>` SVG y piezas de decoración; `cuarto()` se reescribe usándolo. `npm run arte:generar` regenera los SVG; la casa entera (`casa_entera.svg`) toma el cuarto nuevo sola.

**Tech Stack:** TypeScript (tsx), SVG generado, Vitest, Playwright solo para capturas.

**Spec:** `docs/superpowers/specs/2026-12-11-cocina-granja-design.md`

## Global Constraints

- Solo colores de `../marca/paleta.md`: chocolate `#44120A`, papel `#FFF6EA`, crema `#F7D7B3`, crema clara `#FCEBD6`, bermellón `#C2412D`, jade `#258574`, matcha `#B7B666`, matcha oscuro `#919146`, menta `#58AD92`, lavanda `#B7A6DA`, lavanda oscura `#7E62B8`, naranja `#E59D45`, naranja clara `#F2C08A`. Se permiten transparencias (rgba) de estos colores para sombras y luz.
- Contornos del cuarto en chocolate `#44120A`; el cuarto nuevo no contiene `#4E2414`.
- Muebles bermellón `#C2412D` con cubierta crema; paredes de tablas crema; madera naranja.
- No se modifican `components/casa/cocina/iso.ts` ni `LUGARES`/`OBJETOS` de `components/casa/cocina/datos.ts`.
- Esta vuelta no cambia los SVG de objetos (`public/arte/cocina/<objeto>_*.svg`), ni el living, ni los escenarios.
- Nada de texto en español dentro de la casa; letras solo en hanzi (米).
- Grano de crayón suave: no debe competir con los objetos que se tocan.
- Nada inclinado de adorno; decoración solo de granja o cocina.
- Nunca `git add -A` ni `git add .`; no tocar `arte-krita/*.ora` ni los PNG/WebP de `public/arte/`.

## Review Focus

1. Que al regenerar (`npm run arte:generar`) solo cambien `public/arte/cocina/cuarto_cocina.svg` y `public/arte/casa/casa_entera.svg` (y fuentes de Krita en `arte-krita/fuentes/`, que no se suben): si cambia otro SVG, se rompió el alcance.
2. Que los objetos tocables sigan cayendo sobre muebles y piso donde estaban (mesones, mesa, repisa): la decoración nueva no puede tapar un `LUGAR`.
3. Que el filtro de grano no deje el SVG pesado ni lento en celular: `cuarto_cocina.svg` bajo 400 KB y un solo `<filter>` de grano reutilizado.
4. Que se lea a tamaño de celular (360 px de ancho): vetas, paja y costura reconocibles sin ruido.
5. Que el `.ora` de Krita de la dueña no se pise (`npm run arte:krita` no corre en este plan).

---

### Task 1: Texturas y colores de la granja

**Files:**
- Create: `scripts/iso/granja.ts`
- Test: `tests/casa/granja-arte.test.ts`

**Interfaces:**
- Produces:
  - `export const GRANJA: { tinta: string; mueble: Colores; cubierta: Colores; madera: Colores; tabla: Colores; paja: Colores; cuero: Colores }`: todos los hex de la paleta (`Colores` de `scripts/iso/dibujo.ts`: `{ a, i, d }` = arriba, izquierda, derecha).
  - `export function defsGranja(): string[]`: los `<pattern>` y el `<filter id="grano">` (uno solo) que usa el cuarto. Ids: `granja-tabla`, `granja-piso`, `granja-paja`, `granja-trenza`, `granja-cuadrille`, `grano`.
  - `export function entintar(svg: string): string`: reemplaza `#4E2414` por `#44120A` (contornos de las primitivas compartidas, que siguen usando el café antiguo para el living).
  - `export const COLORES_PALETA: readonly string[]`: los 13 hex de la paleta, en mayúsculas.

- [ ] **Step 1: Write the failing test** `tests/casa/granja-arte.test.ts`:
  - `"GRANJA usa solo colores de la paleta"`: todo hex dentro de `GRANJA` (recorrer valores) está en `COLORES_PALETA`; `GRANJA.tinta === "#44120A"`; `GRANJA.mueble.i === "#C2412D"`.
  - `"defsGranja trae un solo filtro de grano y los patrones con id"`: `defsGranja().join("")` contiene exactamente una vez `<filter id="grano"` y contiene `id="granja-tabla"`, `id="granja-piso"`, `id="granja-paja"`, `id="granja-trenza"`, `id="granja-cuadrille"`; todo hex de color (`/#[0-9A-Fa-f]{6}/g`) en el texto está en `COLORES_PALETA` (comparando en mayúsculas).
  - `"entintar cambia el café antiguo por chocolate"`: `entintar('<path stroke="#4E2414"/><g fill="#4e2414"/>')` no contiene `4E2414` (sin importar mayúsculas) y contiene `#44120A` dos veces.
- [ ] **Step 2:** `npx vitest run tests/casa/granja-arte.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar `scripts/iso/granja.ts`. El grano: `feTurbulence` (fractalNoise) recortado a la figura (`feComposite operator="in"`) con opacidad baja, más un `feDisplacementMap` de escala ≤ 2 para el borde de crayón; el color del grano es chocolate. Patrones: tablas con vetas suaves, piso de tablas naranja con vetas, briznas de paja (naranja clara + naranja), trenza de canasto, cuadrillé del mantel (bermellón sobre papel).
- [ ] **Step 4:** `npx vitest run tests/casa/granja-arte.test.ts` → PASS.
- [ ] **Step 5: Commit** `git add scripts/iso/granja.ts tests/casa/granja-arte.test.ts` y `git commit -m "feat(arte): texturas y colores de la cocina de granja"`.

### Task 2: El cuarto de la cocina, de granja

**Files:**
- Modify: `scripts/arte-iso.ts` (función `cuarto()`, y donde se escribe `cuarto_cocina`)
- Regenerated: `public/arte/cocina/cuarto_cocina.svg`, `public/arte/casa/casa_entera.svg`
- Test: `tests/casa/granja-arte.test.ts` (agregar)

**Interfaces:**
- Consumes: `GRANJA`, `defsGranja()`, `entintar()`, `COLORES_PALETA` de Task 1.
- Produces: el SVG del cuarto en la misma ruta y con el mismo encuadre (`viewBox="0 0 1000 1000"`, 2000 px) que hoy.

- [ ] **Step 1: Write the failing tests** (en el mismo archivo):
  - `"el cuarto de la cocina es de granja"`: leer `public/arte/cocina/cuarto_cocina.svg`; no contiene `4E2414` (sin mayúsculas); contiene `filter="url(#grano)"`, `url(#granja-paja)`, `url(#granja-tabla)`, `#C2412D` y `米`; su `viewBox` es `0 0 1000 1000`; pesa menos de 400 KB.
  - `"el cuarto usa solo la paleta"`: todo hex de 6 dígitos del archivo está en `COLORES_PALETA` (mayúsculas).
- [ ] **Step 2:** `npx vitest run tests/casa/granja-arte.test.ts` → FAIL (el cuarto actual tiene `#4E2414` y no tiene grano).
- [ ] **Step 3:** Reescribir `cuarto()` con el contenido del spec: paredes de tablas crema (patrón `granja-tabla`) con viga y pilar de madera naranja; piso de tablas naranja (`granja-piso`); mesones con frentes bermellón y cubierta crema en las mismas medidas de `MUEBLES`; fardo de paja amarrado con cuerda bermellón en un rincón libre; canasto trenzado en la repisa; campana de vaca colgada del pilar; ristra de ajos o ajíes colgando; sacos de grano con `米`; mantel cuadrillé en la mesa; sillas con asiento de cuero (bermellón con costura papel punteada). Grano aplicado (`filter="url(#grano)"`) a las superficies grandes de madera, paja y cuero, no al cuarto entero. Pasar el SVG final del cuarto por `entintar()`. Mantener las `parte(...)` de Krita con nombres que describan las capas nuevas. Regenerar con `npm run arte:generar`. Antes de elegir dónde va cada adorno, leer `LUGARES` en `datos.ts`: ningún adorno encima de un lugar de objeto.
- [ ] **Step 4:** `npx vitest run` → todo PASS; `npx tsc --noEmit` limpio; `git status --short public/` muestra modificados solo `public/arte/cocina/cuarto_cocina.svg` y `public/arte/casa/casa_entera.svg`.
- [ ] **Step 5: Commit** `git add scripts/arte-iso.ts public/arte/cocina/cuarto_cocina.svg public/arte/casa/casa_entera.svg tests/casa/granja-arte.test.ts` y `git commit -m "feat(arte): cocina de granja, Granero rojo"`. No subir `arte-krita/fuentes/` ni `components/casa/arte/manifiesto-arte.json` si solo cambió el fin de línea.

### Task 3: Capturas para la dueña

**Files:**
- Ninguno del proyecto (capturas en la carpeta temporal de la sesión).

- [ ] **Step 1:** Con `npm run dev`, capturar con Playwright: (a) `cuarto_cocina.svg` solo a 1000 px; (b) la cocina dentro del juego en `/inmersion` a 360×740 y 1280 de ancho, con los objetos encima (para abrir la cocina sin jugar, escribir en `localStorage` el avance con el living completo: ver `components/casa/avance.ts`); (c) la primera pantalla de `/` a 360×740 (casa entera).
- [ ] **Step 2:** Mirar las capturas y corregir en `scripts/arte-iso.ts`/`scripts/iso/granja.ts` lo que choque con la Review Focus (objetos tapados, grano fuerte, ruido a 360 px). Regenerar, repetir las pruebas de Task 2, commit `fix(arte): ajustes de la cocina de granja` si hubo cambios.
- [ ] **Step 3:** Restaurar `components/casa/arte/manifiesto-arte.json` si solo cambió el fin de línea; detener el servidor. Entregar las rutas de las capturas.
