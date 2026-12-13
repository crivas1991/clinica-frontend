# clinica-frontend

Interfaz web (Next.js) de la app interna de la clínica: login, pacientes, asignaciones a salas, agenda de citas, procedimientos, inventario de insumos, reportes y catálogos.

> Estado: **fase 0 pendiente**. El repositorio solo contiene documentación y reglas; el proyecto Next.js aún no se ha generado.

## Documentación

| Documento | Contenido |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Reglas obligatorias (seguridad, convenciones, git) para personas y agentes de IA |
| `clinica-infra` (repo hermano) | Docker Compose de producción, Caddy y respaldos |
| `../../Documentación/Propuesta-Clinica.md` | Diseño completo: pantallas, endpoints, roles, despliegue y decisiones |

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · React Hook Form + zod · FullCalendar

## Cómo se conecta con la API

El navegador solo habla con este frontend. Next.js llama a `clinica-backend-api` **desde el servidor** y guarda el token de sesión en una cookie `httpOnly`, así el token nunca llega al JavaScript del navegador.

## Requisitos

- Node.js 22 y Docker Desktop.

## Puesta en marcha

Se completará en la fase 0 (`.env.example`, Docker Compose y login).

## Despliegue

Oracle Cloud *Always Free* (una VM con Docker Compose + Caddy para HTTPS). Más adelante, DigitalOcean. Detalle en la sección 9 de la propuesta.
