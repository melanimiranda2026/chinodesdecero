# Chino con la Vaca 🐄 — chino mandarín desde cero, jugando

**Sitio en vivo: [chinoconlavaca.com](https://chinoconlavaca.com)**

Chino con la Vaca enseña tus primeras palabras en chino mandarín a hispanohablantes a través del juego. En vez de memorizar listas, exploras una cocina interactiva con una vaca: tocas, arrastras y escuchas, y aprendes a reconocer palabras por el oído. Gratis y pensado para el celular.

> Más de 2.000 personas aprendiendo chino con nosotros (dic 2026).

## Qué tiene

- **La casa de la vaca:** escenarios interactivos con objetos, audio y tonos. Hoy está la cocina; vienen el dormitorio, el living y el baño.
- **Puzzle:** ejercicios para practicar lo aprendido.
- **Videos:** videoteca de las series de TikTok de [@chinesebymeli](https://www.tiktok.com/@chinesebymeli).
- **Método Jìn 浸:** aprender por inmersión, primero escuchando y después leyendo.
- **Avance guardado:** con tu correo sigues donde quedaste, en cualquier dispositivo.

## Cómo está hecho

| Capa | Tecnología |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript |
| Datos y login | Supabase (auth por correo, avance, suscripciones) |
| Hosting y analítica | Vercel, Vercel Analytics y Speed Insights |
| Pruebas | Vitest + Testing Library, Playwright (e2e) |
| Arte | Ilustraciones propias hechas en Krita |

## Correr en local

```bash
npm install
cp .env.example .env.local   # completa las claves de Supabase
npm run dev
```

Otros comandos: `npm test` (pruebas unitarias), `npm run e2e` (pruebas de punta a punta).

## Sobre mí

Soy Melani Miranda, estudiante de Ingeniería Comercial en la UC y fundadora de Chino con la Vaca. Me apasiona el chino, y construir esta página es mi forma de aprender el idioma: cada palabra que enseño, primero la aprendo yo. Diseñé el producto, el método y el contenido, y construí el sitio.

[LinkedIn](https://www.linkedin.com/in/melanimiranda/) · [TikTok](https://www.tiktok.com/@chinesebymeli)
