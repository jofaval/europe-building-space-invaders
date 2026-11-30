# Valencia Invaders

Un arcade 2.5D de oleadas infinitas sobre una interpretación en pixel art del Edificio Europa de Valencia. Pilota entre proyectiles, derriba la formación antes de que alcance el edificio y supera tu récord local.

**Para jugar, abre `jugar.html` en un navegador de escritorio moderno y pulsa `Enter`.** Es un archivo autónomo: no necesita instalación, servidor ni conexión a Internet. La música y los efectos empiezan tras la primera interacción.

| Acción | Control |
| --- | --- |
| Mover la nave | `←` / `→` o `A` / `D` |
| Disparar | Mantén `Espacio` |
| Pausar o continuar | `P` |
| Silenciar o activar el sonido | `M` |
| Pantalla completa | `F` |

Con el ratón, mantén pulsado el escenario y arrastra para moverte mientras disparas. Las pantallas táctiles también tienen botones de movimiento y fuego. La partida se pausa al cambiar de pestaña o abrir los ajustes.

Tienes tres vidas y un escudo temporal tras cada impacto. Los exploradores dan 100 puntos; los centinelas, 200; y los comandantes, 300. Las cinco mejores partidas terminadas y las preferencias de sonido se guardan en el navegador cuando el almacenamiento local está disponible.

## Desarrollo

Requiere Node.js 22.12 o posterior y npm.

```sh
npm ci
npm run dev
```

`npm test` comprueba la simulación. `npm run build` genera el sitio estático en `dist/` y actualiza `jugar.html`; este último se distribuye con el proyecto para poder abrirlo directamente. `npm run preview` permite probar el sitio compilado.

La simulación usa pasos fijos independientes de la frecuencia del monitor. Canvas 2D compone fachadas en perspectiva, capas de paralaje, sprites y partículas sobre una ciudad pregenerada. Web Audio sintetiza la pieza original **Neon Skyline** y los efectos de disparos y explosiones, con volumen independiente para música y efectos.

El escenario es una interpretación artística, no una reconstrucción cartográfica. Los gráficos y el audio se generan localmente; no se incluyen fotografías, capturas ni grabaciones del juego clásico. Las fuentes Jersey 10 y Space Grotesk se distribuyen con sus licencias SIL Open Font License en `public/fonts/`.

## GitHub Pages

Cada cambio en `main` ejecuta las pruebas y compila el juego. Si ambos pasos tienen éxito, GitHub Actions publica `dist/` en [el sitio de Valencia Invaders](https://jofaval.github.io/europe-building-space-invaders/).

Para volver a desplegar la misma versión, abre **Actions → Desplegar en GitHub Pages → Run workflow** y selecciona `main`.
