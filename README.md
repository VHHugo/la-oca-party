# La Oca Party

Juego multijugador móvil en tiempo real inspirado en **La Oca tradicional mexicana** mezclado con mecánicas de **Mario Party**.

## Stack
- **Frontend:** React, Vite, Tailwind CSS (mobile-first vertical, 100% táctil, tema claro y oscuro)
- **Backend:** Node.js, Express y Socket.io en `/server` (árbitro autoritativo, CORS abierto, escuchando en `0.0.0.0`)
- **Arte:** 2D vectorial plano (SVG + HTML5 Canvas) inspirado en cartón y tinta mexicana
- **Audio:** Efectos retro sintetizados con Web Audio API + botón de silenciar

## Cómo ejecutar
```bash
# 1. Instalar dependencias (si aún no están instaladas)
npm --prefix server install
npm --prefix client install

# 2. Modo desarrollo (levanta frontend + backend e imprime tu IP LAN para teléfonos)
npm run dev

# 3. Pruebas automáticas del motor del tablero
npm run test:engine

# 4. Compilar frontend y servir todo desde Node.js
npm run build
npm start
```

Conecta todos los teléfonos a la misma red Wi-Fi y abre la dirección `http://<TU_IP_LOCAL>:5173` (en `npm run dev`) o `http://<TU_IP_LOCAL>:3001` (en `npm start`).
