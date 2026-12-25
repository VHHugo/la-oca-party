import { io } from 'socket.io-client';

function resolveServerUrl() {
  if (import.meta.env.VITE_SERVER_URL) {
    return import.meta.env.VITE_SERVER_URL;
  }
  const { origin, protocol, hostname, port } = window.location;
  // In Vite dev server (default port 5173), point to backend port 3001 on the same LAN host
  if (port === '5173' || port === '5174') {
    return `${protocol}//${hostname}:3001`;
  }
  // When served directly by Express/Node (e.g. http://192.168.1.83:3001 or deployed), use current origin
  return origin;
}

export const socket = io(resolveServerUrl(), {
  autoConnect: true,
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 15,
  reconnectionDelay: 600,
});
