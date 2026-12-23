# Ludo para BoardGames

Juego de fichas y dado para [Boardgames-host](https://github.com/calli97/Boardgames-host).
Se instala desde el panel del admin con `calli97/boardgame-ludo`.

## Reglas (tal como están implementadas)

- **Jugadores:** 2 a 4, con 4 fichas cada uno. Con 2 jugadores se usan
  cuadrantes enfrentados. El color de cada uno es el que eligió en la sala.
- **Dado:** lo tira el host (aleatoriedad sembrada y guardada).
- **Salir:** una ficha sale de casa solo con un 6, a su casillero de salida.
- **Recorrido:** 52 casilleros comunes en sentido horario; cada ficha da la
  vuelta (51 casilleros), entra a su pasillo de 5 casilleros y llega a la meta.
- **Meta exacta:** para llegar hace falta el número justo; si la tirada se
  pasa, esa ficha no se puede mover.
- **6:** después de mover con un 6 (o de sacar un 6 sin poder mover) se vuelve
  a tirar. Con la opción "Tres 6 seguidos pierden el turno" (por defecto sí),
  el tercer 6 seguido pasa el turno sin mover.
- **Comer:** al caer en un casillero del recorrido con fichas rivales, vuelven
  todas a su casa. Las propias se pueden apilar.
- **Seguros:** las 4 salidas y las 4 estrellas (8 casilleros): ahí no se come.
- **Sin jugada:** si con la tirada no se puede mover ninguna ficha, el turno
  pasa solo.
- **Fin:** gana el primero que lleva sus 4 fichas a la meta. Con la opción
  "Seguir hasta completar el ranking", se sigue jugando hasta que queda uno; el
  ranking es el orden de llegada.
- Las fichas no bloquean el paso (no hay barreras).

No hay información oculta: todos ven el tablero completo.

## Animaciones

Cada tirada muestra la mano que sacude el vaso y tira el dado, y las fichas
avanzan casillero por casillero (las comidas vuelven volando a su casa). Qué se
anima sale de comparar dos vistas en `src/client/effects.ts`; los dibujos están
en `DiceThrow.tsx` y `TokenMove.tsx`. El botón "Animar" las
apaga. Se anima aunque el sistema pida "reducir movimiento", porque un escritorio
remoto lo pide solo (`animated.ts`).

Cada animación empieza cuando el navegador está dibujando la ventana
(`drawing.ts`). Si otra ventana la tapa, espera y se ve al volver. Si la partida
avanzó más de tres jugadas mientras tanto, va directo a las últimas.

## Desarrollo

```bash
npm install
npm run dev      # host de prueba: cambiá de jugador arriba
npm test
npm run build    # dist/ + chequeo de logic.js
```

Publicar: subir `version` en `boardgame.json` y `package.json` y pushear el tag
`vX.Y.Z`; la Action arma el zip y crea el release.
