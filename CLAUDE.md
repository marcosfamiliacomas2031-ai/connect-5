# CLAUDE.md

Repositorio de **clase / práctica**: contiene ejercicios independientes (sin relación de
código entre sí). Cada parte se trata como un mini-proyecto aparte.

Partes actuales:

1. **`calendario/`** — App web Node.js (sin dependencias) con API REST y recordatorios por Telegram.
2. **`src/`** — Ejercicio React + TypeScript (en construcción, ver «Estado / pendientes»).
3. **`connect5.html`** y **`pong.html`** — Juegos standalone en HTML.

> Antes de tocar el código, respeta las reglas de `.claude/rules/` (React, testing, reporting).

---

## Stack

| Parte        | Tecnología |
|--------------|------------|
| `calendario/` | Node.js **18+** con módulos nativos (`http`, `fs`, `path`, `url`) y `fetch` global. **Sin dependencias externas**. Frontend en HTML/CSS/JS vanilla. Persistencia en JSON. |
| `src/`        | React + TypeScript. **Bundler previsto: Vite** (aún no configurado). |
| Juegos        | HTML + CSS + JavaScript vanilla (un solo archivo cada uno). |
| Testing       | **Vitest** + **Testing Library** (script `test` listo; aún sin archivos de prueba). |

---

## Estructura

```
clase/
├── package.json          # Raíz: solo devDeps (vitest, @vitest/ui). Falta script "test".
├── index.html            # Redirige a connect5.html
├── connect5.html         # Juego Connect 5 (standalone)
├── pong.html             # Juego Pong (standalone)
├── .claude/rules/        # Reglas del proyecto (react, testing, reporting)
├── src/                  # Ejercicio React + TS (sin build configurado aún)
│   ├── Users.tsx         # Componente que lista usuarios desde una API
│   └── hooks/
│       └── useFetch.ts   # Hook genérico de fetch (data/loading/error)
└── calendario/           # App calendario + recordatorios Telegram
    ├── server.js         # Backend: servidor estático + API REST + scheduler
    ├── app.js            # Frontend: vistas mes/semana/día, formularios, llamadas API
    ├── index.html        # Estructura de la interfaz
    ├── style.css         # Estilos (responsive, color por tipo de evento)
    ├── package.json      # scripts: start / dev (node server.js)
    ├── .env.example      # Plantilla: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, PORT
    └── data/
        └── events.json   # "Base de datos" local (se crea automáticamente)
```

---

## Comandos

### calendario
```bash
cd calendario
cp .env.example .env     # configurar token y chat id de Telegram
node server.js           # o: npm start  -> http://localhost:3000
```
No requiere `npm install` (sin dependencias).

### src (React)
Aún **no hay tooling** (Vite/tsconfig) ni script de arranque. Pendiente de configurar.

### Tests
```bash
npm test          # vitest run --passWithNoTests (una pasada, sin watch)
npm run test:watch # vitest en modo watch
```
Aún **no hay archivos de prueba**: `--passWithNoTests` evita que falle mientras tanto.

> **Hook automático**: tras crear/editar un archivo de código (`.js/.jsx/.ts/.tsx/.mjs/.cjs`),
> un hook `PostToolUse` ejecuta `vitest run` automáticamente (ver `.claude/settings.json` y
> `.claude/hooks/run-vitest.mjs`). Si una prueba falla, el error se reporta para corregirlo en el acto.

---

## Funciones críticas

### `calendario/server.js`
- **`validateEvent(body)`** — Valida y normaliza un evento en el servidor antes de guardarlo. Toda entrada se valida aquí (fuente de verdad de las reglas de negocio).
- **`checkReminders()`** — Scheduler que corre cada **30 s** (`CHECK_INTERVAL_MS`); decide qué recordatorios enviar a Telegram y marca `reminderSent`.
- **`sendTelegramMessage(text)`** — Envía a la API de Telegram. Devuelve `{ ok, error }`; nunca lanza.
- **`handleApi(req, res, pathname)`** — Router de la API REST.
- **`serveStatic(...)`** — Sirve archivos estáticos con protección contra *path traversal*.
- **`loadEnv()`** — Parser propio de `.env` (sin librerías).

### `src/hooks/useFetch.ts`
- **`useFetch<T>(url)`** — Hook genérico: devuelve `{ data, loading, error }`; re-ejecuta al cambiar `url`.

### API REST del calendario
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/config` | Estado de Telegram + opciones (tipos, recordatorios) |
| GET | `/api/events` | Lista de eventos |
| POST | `/api/events` | Crear evento |
| PUT | `/api/events/:id` | Editar evento |
| DELETE | `/api/events/:id` | Eliminar evento |
| POST | `/api/events/:id/complete` | Alternar completado/pendiente |
| POST | `/api/telegram/test` | Mensaje de prueba a Telegram |

---

## Reglas de negocio (calendario)

**Validación de eventos** (`validateEvent`):
- `title`: obligatorio, no vacío, máx. **120** caracteres.
- `description`: opcional, se recorta a **1000** caracteres.
- `date`: formato `AAAA-MM-DD` obligatorio.
- `startTime`: formato `HH:MM` obligatorio.
- `endTime`: opcional; si existe, formato `HH:MM` y **no puede ser anterior** a `startTime`.
- `type`: uno de `clase`, `cita`, `reunion`, `tarea`, `otro`.
- `reminderMinutes`: uno de `0, 5, 10, 15, 30, 60`.

**Recordatorios** (`checkReminders`):
- Se omiten eventos `completed`, ya enviados (`reminderSent`) o con `reminderMinutes <= 0`.
- El aviso se dispara solo dentro de la ventana **[hora_aviso, hora_inicio]** (no reenvía eventos pasados).
- Al editar fecha/hora/recordatorio de un evento, se **rearma** el aviso (`reminderSent = false`).
- Requiere `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID`; si faltan, el scheduler no envía nada.

**Seguridad / límites:**
- El **token de Telegram vive solo en el servidor** (`.env`), nunca se expone al frontend.
- Cuerpo de petición limitado a **1 MB**.
- Protección contra *path traversal* al servir estáticos.
- `.env` y los datos están en `.gitignore`.

---

## Convenciones (`.claude/rules/`)

**React** — Componentes funcionales; TypeScript; archivos < **300 líneas**; preferir hooks personalizados.

**Testing** — Vitest + Testing Library; patrón **Arrange-Act-Assert**; pruebas independientes.

**Reporting** — Reportes claros con: total de pruebas, exitosas/fallidas, cobertura si está disponible,
errores descriptivos, fecha/hora, y veredicto final explícito **PASS / FAIL**.

---

## Estado / pendientes

- `src/`: falta configurar **Vite + tsconfig** y un script de arranque; React no está instalado.
- Raíz: el script `test` ya existe, pero aún **no hay archivos de prueba** (Vitest preparado).
- Los juegos y `calendario/` son independientes; no comparten build ni dependencias.
