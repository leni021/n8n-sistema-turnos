# Sistema de turnos con n8n

Automatización hecha en n8n para un negocio que atiende con turnos (barbería, consultorio, taller). Recibe reservas por webhook, valida los datos, evita turnos duplicados, guarda todo en Google Sheets, confirma por mail y manda un recordatorio el día anterior.

Pensado como proyecto real y simple: dos workflows, sin servidores propios y con una hoja de cálculo como base de datos.

## Cómo funciona

```mermaid
flowchart LR
  A[POST /webhook/turnos] --> B[Validar y normalizar]
  B -->|datos inválidos| E400[Responde 400 con los errores]
  B -->|datos válidos| C[Buscar horario en Google Sheets]
  C -->|ocupado| E409[Responde 409]
  C -->|libre| D[Guardar turno]
  D --> F[Mail de confirmación]
  F --> G[Responde 200 con el código del turno]
```

Workflow 1, reservar turno (`workflows/01-reservar-turno.json`):

1. Un Webhook recibe un POST con `nombre`, `email`, `servicio`, `fecha` (AAAA-MM-DD) y `hora` (HH:MM).
2. Un nodo Code valida: nombre, formato de email, servicio de la lista, fecha real y no pasada (hasta 60 días), hora en bloques de 30 minutos dentro del horario de atención, y que no sea una hora que ya pasó hoy. Usa la hora de Buenos Aires.
3. Si hay errores, responde 400 con la lista de qué corregir.
4. Consulta la hoja `Turnos` para ver si ya existe un turno confirmado en esa fecha y hora. Si existe, responde 409.
5. Si está libre, guarda el turno con un código único, envía el mail de confirmación por Gmail y responde 200.

Workflow 2, recordatorios (`workflows/02-recordatorios-diarios.json`):

1. Todos los días a las 9:00 lee la hoja `Turnos`.
2. Un nodo Code se queda con los turnos de mañana que siguen confirmados y sin recordatorio.
3. Envía el mail de recordatorio y marca la fila con `recordatorio_enviado = si` para no repetirlo.

## Estructura del repo

```
workflows/01-reservar-turno.json         workflow de reservas (importar en n8n)
workflows/02-recordatorios-diarios.json  workflow de recordatorios (importar en n8n)
plantilla-turnos.csv                     encabezados de la hoja de Google Sheets
codigo/validar.js, codigo/manana.js      el código JavaScript de los nodos Code, para leerlo fácil
pruebas/test.js                          pruebas de la lógica de validación y recordatorios
ejemplos/pedido.json                     ejemplo de pedido para probar el webhook
```

## Puesta en marcha

1. Creá una Google Sheet con una pestaña llamada `Turnos` e importá `plantilla-turnos.csv` (o copiá los encabezados). Formateá las columnas `fecha` y `hora` como texto plano.
2. En n8n, importá los dos archivos de `workflows/` (Workflows, Import from file).
3. En los nodos de Google Sheets, pegá el ID de tu hoja (está en la URL, entre `/d/` y `/edit`) y elegí tu credencial de Google. En los nodos de Gmail elegí tu credencial de Gmail.
4. Activá el workflow 1 y probalo con curl. Con el workflow sin activar usá la URL de prueba `/webhook-test/turnos`.

```bash
curl -X POST https://TU-N8N/webhook/turnos \
  -H "Content-Type: application/json" \
  -d @ejemplos/pedido.json
```

   El ejemplo trae una fecha fija: cambiala por una fecha futura o el webhook va a responder 400.

5. Activá el workflow 2 para los recordatorios diarios.

Para correr las pruebas de la lógica (hace falta Node.js 18 o superior): `node pruebas/test.js`.

## Respuestas del webhook

| Código | Cuándo | Cuerpo |
| --- | --- | --- |
| 200 | Turno guardado | `{"ok":true,"id":"T202612181030-AB12","mensaje":"..."}` |
| 400 | Datos inválidos | `{"ok":false,"errores":["email: formato inválido"]}` |
| 409 | Horario ocupado | `{"ok":false,"error":"Ese horario ya está ocupado",...}` |

## Personalizar

Al inicio de `codigo/validar.js` (el nodo Code "Validar y normalizar") están los servicios, el horario de apertura y cierre y los días máximos de anticipación.

## Límites conocidos

Usa Google Sheets como base de datos, así que no está pensado para mucho volumen ni para dos reservas exactamente simultáneas del mismo horario. Para eso conviene pasar a una base como Postgres o Supabase.

## Cómo se hizo

Proyecto de aprendizaje desarrollado con asistencia de IA (Claude). La lógica de validación está cubierta por pruebas que se pueden correr localmente. Además, el flujo completo se probó de punta a punta en una instancia local de n8n en Docker, conectada a Google Sheets y Gmail con OAuth2: reserva válida (200, fila nueva en la hoja y mail de confirmación), horario ocupado (409), datos inválidos (400) y recordatorio del día anterior (mail enviado y fila marcada con recordatorio_enviado = si). Para usarlo hay que crear credenciales propias de Google en n8n.
