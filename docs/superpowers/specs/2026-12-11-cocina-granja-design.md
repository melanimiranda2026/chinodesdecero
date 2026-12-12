# Cocina de granja: primera vuelta (el cuarto)

Fecha: 11 dic. 2026 · Estado: borrador para aprobar

## Por qué

La cocina se ve correcta pero genérica (pared durazno, muebles verdes, todo plano). La dueña quiere que la casa de 小牛 tenga personalidad: una casa de campo, con texturas de cuero y paja, sin perder que se lea de inmediato como cocina. Se itera de a poco: primero el cuarto, después los objetos.

## Decisiones de la dueña

- **Temática:** cocina de una casa de campo (opción A), con guiños de establo (fardo de paja, campana de vaca). No una cocina armada dentro del establo.
- **Color:** "Granero rojo": muebles bermellón `#C2412D` con cubierta crema, paredes de tablas crema, madera naranja.
- **Textura:** nivel C, detalle dibujado (vetas, briznas, costuras) más un grano de crayón suave, para que combine con 小牛.
- **Contenido del cuarto (aceptado):** paredes de tablas crema con viga y pilar de madera; piso de tablas naranja con vetas; muebles bermellón; fardo de paja amarrado en un rincón; canasto de paja trenzada en la repisa; campana de vaca colgada del pilar; sillas con asiento de cuero cosido; ristras de ajo o ají colgando; sacos de grano con 米; mantel cuadrillé en la mesa.
- **Alcance de esta vuelta:** solo el cuarto (paredes, piso, muebles, decoración). Los objetos que se tocan (refri, olla, tetera, taza, etc.) no cambian; van en la segunda vuelta.

## Restricciones

- Solo colores de `marca/paleta.md`. Contornos en chocolate `#44120A` (la cocina de hoy usa el café antiguo `#4E2414`: se reemplaza en todo el cuarto).
- La cuadrícula isométrica, las medidas de los muebles (`components/casa/cocina/iso.ts`) y los lugares de los objetos (`datos.ts`, `LUGARES`) no se mueven: el juego tiene que seguir funcionando igual.
- El grano no puede competir con los objetos que se tocan: debe quedar suave y los objetos deben seguir destacando.
- Dentro de la casa no hay texto en español; si algo lleva letras, son hanzi (米).
- Nada copiado de las referencias de Pinterest: son solo inspiración de ambiente.
- Sin inclinaciones raras ni decoración que no sea de granja o cocina.

## Enfoques considerados

1. **Generado en código (elegido).** Se cambia el dibujo de la cocina en `scripts/arte-iso.ts` y se regenera con `npm run arte:generar`. Las texturas van como patrones SVG y el grano como filtro. Mantiene posiciones y capas, y se puede iterar rápido.
2. **Pintado a mano en Krita.** Más expresivo, pero depende del tiempo de la dueña y es lento de iterar. Sigue disponible después, encima del dibujo generado (`docs/arte.md`).
3. **Imagen generada por IA.** Rápido, pero difícil de calzar con la cuadrícula y las capas del juego, y de mantener dentro de la paleta.

## Qué se ve afectado

- `public/arte/cocina/cuarto_cocina.svg` (el cuarto).
- `public/arte/casa/casa_entera.svg`: la vista de la casa entera (también en la primera pantalla de la landing) incluye la cocina, así que cambia con ella.
- `arte-krita/cuarto_cocina.ora` no se pisa (es trabajo de la dueña); si quiere las capas nuevas, se rehace a pedido.

## Cómo se revisa

Cada vuelta termina con capturas del cuarto (solo, en el juego y en la casa entera) para la dueña. No se publica hasta que ella lo apruebe.

## Lo que decide quien construye

Cantidad y posición exacta de la decoración, cómo se arma el grano (filtro o patrón) mientras se vea suave, y cuántas vetas o briznas hay, siempre que se lea como cuero, paja y madera a tamaño de celular.

## Segunda pasada (12 dic. 2026): distribución D

La dueña comparó cuatro distribuciones y eligió la D. Cambia lo que decían las restricciones: los muebles y los objetos sí se movieron.

- Mesa con sus pisos, silla, lámpara y ventana 窗户 en la pared izquierda; refri en la derecha, junto a la cocina; fardo, canasto de huevos y saco 米 en la esquina derecha.
- Refri crema con manija de cuero cosido; silla con asiento de cuero; ventana con la madera y la cortina de la granja. Contorno chocolate en todos los objetos de la cocina.
- Frasco de cucharas junto al lavaplatos, lejos de la tetera.
- Encima del refri: planta que cuelga y lechera de campo (antes una caja que no se entendía). El teléfono 手机 pasó a la repisa de los frascos.
- Refri por fuera (看): primer plano de la puerta con foto familiar, foto del gato, dibujo, lista de compras, 你好 e imanes que se arrastran. Solo palabras con audio ya grabado.
- El fardo y el saco van en `cuarto_cocina_frente.svg`, que se dibuja encima del refri.
- En celular la cámara parte centrada (`X_VERTICAL` = 500).
