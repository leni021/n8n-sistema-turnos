// Recibe todas las filas de la hoja "Turnos" y deja solo los de mañana
// que estén confirmados y todavía no tengan recordatorio.

const TZ = 'America/Argentina/Buenos_Aires';
const manana = new Date(Date.now() + 86400000).toLocaleDateString('en-CA', { timeZone: TZ }); // AAAA-MM-DD

const pendientes = $input.all()
  .map((i) => i.json)
  .filter((fila) => String(fila.fecha).trim() === manana
    && String(fila.estado).trim() === 'confirmado'
    && String(fila.recordatorio_enviado).trim() !== 'si'
    && String(fila.email || '').includes('@'));

// Si no hay turnos para recordar, el workflow termina acá
return pendientes.map((fila) => ({
  json: { id: fila.id, nombre: fila.nombre, email: fila.email, servicio: fila.servicio, fecha: fila.fecha, hora: fila.hora },
}));
