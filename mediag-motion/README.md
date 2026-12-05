# medIAG · presentación en movimiento

Versión web de `MEDIAG_Presentacion_Final_V02.pdf` (35 láminas), reconstruida en HTML y SVG nativos con motion graphics experimentales. Abrir `index.html` en Chrome o Edge. Funciona sin conexión y sin instalar nada. Las fuentes (Anaktoria, Akzidenz Grotesk Next y TT Autonomous Mono, las mismas del PDF) están en `fonts/`.

## Controles

- → / Espacio / Page Down / Enter, o clic en la mitad derecha: siguiente. ← / Page Up, o clic en la mitad izquierda: anterior. En pantallas táctiles: deslizar.
- Inicio / Fin: primera / última lámina. `#12` en la URL abre la lámina 12.
- I: índice. F: pantalla completa. R: repetir la animación de la lámina. H: ocultar la barra.
- M: activar o desactivar el movimiento. Se respeta la preferencia del sistema de reducir movimiento; `index.html?still` abre sin animaciones.
- La barra inferior aparece al mover el ratón y se oculta sola.

## Movimiento

- **Tipografía que se fragmenta**: los títulos llegan en pedazos, letra por letra, y se recomponen. Hay cuatro variantes (estallido, estiramiento vertical, barrido horizontal y lluvia) que se alternan de una lámina a otra. Al salir, las letras explotan.
- **Cursor**: las letras de títulos y cifras grandes se apartan del puntero. Las hebras del fondo también reaccionan.
- **Glitch**: en cada transición hay un destello de bandas horizontales. En reposo, algunas letras tiemblan de vez en cuando. La portada se corta en franjas desplazadas.
- **Fondo generativo**: las hebras punteadas cuelgan de una banda, igual que la imagen de portada, y crecen al entrar. En las demás láminas quedan como un fantasma tenue. Se desactiva en tablas densas y respaldos.
- **Gráficos**: las líneas se dibujan solas y los nodos aparecen con un pequeño rebote. Las cifras cuentan hasta su valor, las barras crecen y las etiquetas mono se decodifican desde glifos aleatorios. Los diagramas (arquitectura funcional, arquitectura tecnológica, RAN, interfaces, trazabilidad) tienen paquetes que recorren los flujos sin detenerse. El JSON del ICD se escribe en pantalla.
- Las animaciones terminan y la lectura queda quieta; solo continúan los paquetes, los pulsos y el fondo.

## Archivos

- `deck.js`: contenido de las 35 láminas. Las coordenadas están en unidades del PDF (1456 × 819), así que la diagramación coincide con el original. Las clases `rise`, `slx`, `fade`, `draw`, `pop` y `grow`, y los atributos `data-fx`, `data-count` y `data-d`, definen el movimiento de cada elemento.
- `motion.js`: motor de fragmentación, decodificación, conteo, transiciones, fondo de hebras, glitch y controles.
- `style.css`: tipografía, tablas y keyframes.
- `verify.mjs`: verificación en tiempo real con Edge por CDP. Ejecutar `node verify.mjs [carpeta]` (Node 22+). Recorre las 35 láminas con movimiento, captura a mitad de la entrada y al final, y reporta errores de consola y elementos que quedaron ocultos. Por defecto guarda en `.qa/`.

Es una carpeta independiente: no modifica `mediag/` ni `mediag-ppt-motion/`.
