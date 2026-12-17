# clinica-frontend

Interfaz web (Next.js) de la app interna de la clínica: login, pacientes, asignaciones a salas, agenda de citas, procedimientos, inventario de insumos, reportes y catálogos.

> Estado: **fase 0**. Login, cambio de contraseña obligatorio, cierre de sesión, menú lateral y seguridad base. Los módulos se irán habilitando en el menú.

## Documentación

| Documento | Contenido |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Reglas obligatorias (seguridad, convenciones, git) para personas y agentes de IA |
| `clinica-infra` (repo hermano) | Docker Compose de producción, Caddy y respaldos |
| `../../Documentación/Propuesta-Clinica.md` | Diseño completo: pantallas, endpoints, roles, despliegue y decisiones |

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · zod (próximamente React Hook Form y FullCalendar)

## Cómo se conecta con la API

El navegador solo habla con este frontend. Next.js llama a `clinica-backend-api` **desde el servidor** y guarda el token de sesión en una cookie `httpOnly`, así el token nunca llega al JavaScript del navegador.

## Requisitos

- Node.js 22.
- El backend (`clinica-backend-api`) levantado con Docker: API en `http://127.0.0.1:8010`.

## Puesta en marcha (desarrollo)

```bash
cp .env.example .env.local   # API_URL apunta al backend local
npm ci
npm run dev                  # http://localhost:3000
```

Entra con el administrador creado por el seeder del backend (`ADMIN_EMAIL` / `ADMIN_PASSWORD` de su `.env`). La primera vez el sistema pide cambiar la contraseña.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Revisión de tipos (después de un `build` o `dev`, que generan los tipos de rutas) |
| `npm run build` | Build de producción (`output: "standalone"`) |
| `npm audit` | Revisa vulnerabilidades de dependencias |
| `docker build -t clinica-frontend .` | Imagen de producción (Node 22 Alpine, usuario sin privilegios) |

### Probar el build de producción en local

```bash
npm run build
cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/
cd .next/standalone
PORT=3010 API_URL=http://127.0.0.1:8010/api/v1 COOKIE_SECURE=false node server.js
```

`COOKIE_SECURE=false` solo sirve para probar por HTTP en tu equipo; en un despliegue real **nunca** se define (producción es solo HTTPS).

## Estructura

```
src/
  proxy.ts                 CSP con nonce + redirección rápida a /login (no es el control de acceso real)
  app/
    (public)/login         /login
    (account)/cambiar-contrasena
    (app)/                 layout con menú lateral; verifica la sesión en el servidor
    sesion/expirada        borra la cookie cuando la API responde 401
  features/auth/           Server Actions, sesión (cookie httpOnly), capa de acceso a datos (dal.ts)
  shared/api/client.ts     único cliente de la API (server-only)
  shared/ui/               formularios, menú, tarjetas
```

## Variables de entorno

| Variable | Uso |
|---|---|
| `API_URL` | URL de la API, leída solo en el servidor (local `http://127.0.0.1:8010/api/v1`; producción `http://api:8000/api/v1` por la red interna de Docker) |
| `API_TIMEOUT_MS` | Tiempo máximo por llamada a la API (por defecto 15000) |
| `COOKIE_SECURE` | Solo `false` para pruebas locales por HTTP |

## Despliegue

Oracle Cloud *Always Free* (una VM con Docker Compose + Caddy para HTTPS). Más adelante, DigitalOcean. Detalle en la sección 9 de la propuesta.
