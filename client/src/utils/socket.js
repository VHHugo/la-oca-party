import { io } from 'socket.io-client';

function resolveServerUrl() {
  if (import.meta.env.VITE_SERVER_URL) {
    return import.meta.env.VITE_SERVER_URL;
  }
  const { origin, protocol, hostname, port } = window.location;
  // In local Vite dev server (5173/5174), point to backend port 3001 on the same LAN host
  if (port === '5173' || port === '5174') {
    return `${protocol}//${hostname}:3001`;
  }
  // In production (Render HTTPS/WSS or Express LAN server), reuse current origin with no hardcoded port
  return origin;
}

export const socket = io(resolveServerUrl(), {
  autoConnect: true,
  transports: ['polling', 'websocket'],
  reconnectionAttempts: 15,
  reconnectionDelay: 600,
});
