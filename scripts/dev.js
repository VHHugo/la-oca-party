import os from 'node:os';
import { spawn } from 'node:child_process';

function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      const familyV4 = net.family === 'IPv4' || net.family === 4;
      if (familyV4 && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const ips = getLocalIPs();
const serverPort = process.env.PORT || 3001;
const clientPort = 5173;

console.log('\n╔════════════════════════════════════════════════════╗');
console.log('║              🎲 LA OCA PARTY - DEV 🎲              ║');
console.log('╠════════════════════════════════════════════════════╣');
console.log(`║  PC Local:     http://localhost:${clientPort}              ║`);
if (ips.length > 0) {
  for (const ip of ips) {
    console.log(`║  Teléfono LAN: http://${ip}:${clientPort}`.padEnd(53) + '║');
  }
} else {
  console.log('║  Teléfono LAN: (No se detectó IPv4 de red local)   ║');
}
console.log(`║  Servidor API: http://0.0.0.0:${serverPort}`.padEnd(53) + '║');
console.log('╚════════════════════════════════════════════════════╝\n');

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const serverProc = spawn(npmCmd, ['--prefix', 'server', 'run', 'dev'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

const clientProc = spawn(npmCmd, ['--prefix', 'client', 'run', 'dev'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

function shutdown() {
  serverProc.kill('SIGTERM');
  clientProc.kill('SIGTERM');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
serverProc.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`[server] salió con código ${code}`);
  }
});
clientProc.on('exit', (code) => {
  if (code !== null && code !== 0) {
    console.error(`[client] salió con código ${code}`);
  }
});
