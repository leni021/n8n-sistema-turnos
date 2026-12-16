// Valida y normaliza el pedido de turno que llega por el webhook.
// Salida: { valido, errores, turno }

// Configuración del negocio (editá estos valores)
const SERVICIOS = ['Corte', 'Barba', 'Corte y barba'];
const APERTURA = '09:00';
const CIERRE = '20:00';        // el último turno empieza 30 minutos antes
const DIAS_MAXIMOS = 60;       // cuántos días hacia adelante se puede reservar
const TZ = 'America/Argentina/Buenos_Aires';

const body = $input.first().json.body || {};
const errores = [];

// Hoy y hora actual en Buenos Aires
const hoy = new Date().toLocaleDateString('en-CA', { timeZone: TZ });                      // AAAA-MM-DD
const ahora = new Date().toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }); // HH:MM

const nombre = String(body.nombre || '').trim();
const email = String(body.email || '').trim().toLowerCase();
const servicioPedido = String(body.servicio || '').trim().toLowerCase();
const fecha = String(body.fecha || '').trim();
const hora = String(body.hora || '').trim();

// Nombre
if (nombre.length < 2 || nombre.length > 60) errores.push('nombre: entre 2 y 60 caracteres');

// Email
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errores.push('email: formato inválido');

// Servicio
const servicio = SERVICIOS.find((s) => s.toLowerCase() === servicioPedido);
if (!servicio) errores.push('servicio: debe ser uno de ' + SERVICIOS.join(', '));

// Fecha
const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && new Date(fecha + 'T00:00:00Z').toISOString().slice(0, 10) === fecha;
if (!fechaValida) {
  errores.push('fecha: formato AAAA-MM-DD');
} else {
  const dias = (new Date(fecha + 'T00:00:00Z') - new Date(hoy + 'T00:00:00Z')) / 86400000;
  if (dias < 0) errores.push('fecha: no puede ser pasada');
  if (dias > DIAS_MAXIMOS) errores.push('fecha: máximo ' + DIAS_MAXIMOS + ' días hacia adelante');
}

// Hora
const horaValida = /^([01]\d|2[0-3]):(00|30)$/.test(hora);
if (!horaValida) {
  errores.push('hora: formato HH:MM en bloques de 30 minutos');
} else {
  const ultimo = (() => { const [h, m] = CIERRE.split(':').map(Number); const t = h * 60 + m - 30; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); })();
  if (hora < APERTURA || hora > ultimo) errores.push('hora: atendemos de ' + APERTURA + ' a ' + CIERRE + ' (último turno ' + ultimo + ')');
  if (fechaValida && fecha === hoy && hora <= ahora) errores.push('hora: ya pasó');
}

if (errores.length > 0) return [{ json: { valido: false, errores } }];

const id = 'T' + fecha.replace(/-/g, '') + hora.replace(':', '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
return [{
  json: {
    valido: true,
    errores: [],
    turno: { id, nombre, email, servicio, fecha, hora, estado: 'confirmado', recordatorio_enviado: 'no', creado: new Date().toISOString() },
  },
}];
