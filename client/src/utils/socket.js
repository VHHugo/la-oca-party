import { io } from 'socket.io-client';

function resolveServerUrl() {
  if (import.meta.env.VITE_SERVER_URL) {
    return import.meta.env.VITE_SERVER_URL;
  }
  const { protocol, hostname, port } = window.location;
  // When served directly by the Node server (npm start), reuse same origin
  if (port === '3001' || port === '') {
    return `${protocol}//${hostname}${port ? `:${port}` : ''}`;
  }
  // In Vite dev mode (port 5173), point to backend port 3001 on the same LAN host
  return `${protocol}//${hostname}:3001`;
}

export const socket = io(resolveServerUrl(), {
  autoConnect: true,
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 10,
  reconnectionDelay: 600,
});
