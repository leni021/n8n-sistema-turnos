const fs = require('fs');
const path = require('path');
const leer = (f) => fs.readFileSync(path.join(__dirname, '..', 'codigo', f), 'utf8');
const validar = new Function('$input', leer('validar.js'));
const manana = new Function('$input', leer('manana.js'));
const TZ = 'America/Argentina/Buenos_Aires';
const enDias = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString('en-CA', { timeZone: TZ });
const base = { nombre: 'Juan Pérez', email: 'juan@example.com', servicio: 'corte', fecha: enDias(3), hora: '10:30' };
const run = (body) => validar({ first: () => ({ json: { body } }) })[0].json;
let fallos = 0;
const esperar = (nombre, cond) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + nombre); if (!cond) fallos++; };

let r = run(base);
esperar('turno válido', r.valido && r.turno.servicio === 'Corte' && /^T\d{8}1030-[A-Z0-9]{4}$/.test(r.turno.id));
esperar('email inválido', !run({ ...base, email: 'juan@' }).valido);
esperar('nombre vacío', !run({ ...base, nombre: ' ' }).valido);
esperar('servicio inexistente', !run({ ...base, servicio: 'tintura' }).valido);
esperar('fecha pasada', !run({ ...base, fecha: enDias(-1) }).valido);
esperar('fecha inexistente', !run({ ...base, fecha: '2026-02-30' }).valido);
esperar('fecha muy lejana', !run({ ...base, fecha: enDias(90) }).valido);
esperar('hora fuera de bloque (10:15)', !run({ ...base, hora: '10:15' }).valido);
esperar('hora antes de abrir (08:30)', !run({ ...base, hora: '08:30' }).valido);
esperar('último turno 19:30 válido', run({ ...base, hora: '19:30' }).valido);
esperar('20:00 ya cerrado', !run({ ...base, hora: '20:00' }).valido);
esperar('body vacío da todos los errores', run({}).errores.length >= 5);
esperar('sin body no rompe', validar({ first: () => ({ json: {} }) })[0].json.valido === false);
r = run({ ...base, fecha: enDias(0), hora: '09:00' });
const ahora = new Date().toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
esperar('hoy a la hora pasada se rechaza (si ya son más de las 09:00)', ahora <= '09:00' || !r.valido);

const filas = [
  { id: 'A', nombre: 'Ana', email: 'ana@x.com', servicio: 'Barba', fecha: enDias(1), hora: '11:00', estado: 'confirmado', recordatorio_enviado: 'no' },
  { id: 'B', nombre: 'Beto', email: 'beto@x.com', servicio: 'Corte', fecha: enDias(1), hora: '12:00', estado: 'confirmado', recordatorio_enviado: 'si' },
  { id: 'C', nombre: 'Caro', email: 'caro@x.com', servicio: 'Corte', fecha: enDias(2), hora: '12:00', estado: 'confirmado', recordatorio_enviado: 'no' },
  { id: 'D', nombre: 'Dani', email: 'dani@x.com', servicio: 'Corte', fecha: enDias(1), hora: '13:00', estado: 'cancelado', recordatorio_enviado: 'no' },
];
const out = manana({ all: () => filas.map((f) => ({ json: f })) });
esperar('recordatorios: solo el turno A', out.length === 1 && out[0].json.id === 'A');
esperar('recordatorios: sin pendientes devuelve vacío', manana({ all: () => [] }).length === 0);
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodas las pruebas pasaron');
process.exit(fallos ? 1 : 0);
