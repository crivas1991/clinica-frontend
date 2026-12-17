# AGENTS.md — clinica-frontend

Reglas para cualquier agente de IA (Claude Code, Copilot, Cursor…) o persona que trabaje en este repositorio. **Son obligatorias.** Si una tarea pide algo que las rompe, detente y pregunta antes de seguir.

## Contexto

- **Qué es:** interfaz web de la app interna de una clínica: login, pacientes, asignaciones a salas, agenda de citas, procedimientos, inventario de insumos, reportes y catálogos.
- **Backend:** `clinica-backend-api` (Laravel). Este frontend lo llama **solo desde el servidor de Next.js** (Server Components, Server Actions y Route Handlers). El navegador **nunca** habla con la API directamente ni conoce el token.
- **Diseño completo** (pantallas, endpoints, roles, decisiones): `../../Documentación/Propuesta-Clinica.md`. Léelo antes de crear pantallas.
- **Usuarios:** personal interno, máximo ~10 usuarios simultáneos. Se muestran **datos de salud**: trátalos como datos sensibles.

## Stack

| Pieza | Versión / paquete |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 |
| Lenguaje | TypeScript en modo `strict`, sin `any` |
| Estilos | Tailwind CSS 4 (+ shadcn/ui si se aprueba) |
| Formularios | React Hook Form + zod |
| Agenda | FullCalendar (edición MIT) |
| Ejecución | Node 22, salida `output: "standalone"` para Docker |

> **Next.js 16 cambia APIs respecto a versiones anteriores** (`proxy.ts` en lugar de `middleware.ts`, `cookies()` y `headers()` asíncronos, caché opcional). Antes de escribir código, consulta la documentación de la versión instalada (`node_modules/next/dist/docs/` o nextjs.org/docs) en lugar de asumir.

## Convenciones

- **Código en inglés:** componentes, tipos, funciones, variables, carpetas y comentarios (`PatientForm`, `type Patient`, `getPatients()`), con los mismos nombres que la API (ver *Glosario de nombres* en la propuesta). Los tipos de TypeScript usan las llaves `snake_case` tal como llegan de la API.
- **URLs que ve el usuario en español** (decisión del usuario): las carpetas de `src/app` llevan nombre en español (`/pacientes`, `/pacientes/nuevo`, `/asignaciones`, `/agenda`, `/procedimientos`, `/inventario`, `/reportes/servicios-realizados`, `/catalogos/...`, `/usuarios`). Todo lo demás, en inglés.
- **Textos de la interfaz en español:** etiquetas, botones, mensajes. Los **estados** llegan de la API en español (`pendiente`, `en_espera`, `iniciada`, `completado`, `cancelado`, `no_asistio`); se muestran con una etiqueta legible (`en_espera` → "En espera").
- Fechas en formato `dd-mm-yyyy`, zona horaria `America/El_Salvador`, montos en USD con 2 decimales (`Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' })`).
- Organización por módulo (en inglés): `src/features/{auth, patients, room-assignments, appointments, patient-services, inventory, reports, catalogs}` + `src/shared`.
- **Server Components por defecto**; `"use client"` solo para interactividad.
- Toda llamada a la API pasa por **un único cliente** `src/shared/api/client.ts`, marcado con `import "server-only"`.
- Validación con zod en el cliente (experiencia de usuario) **y** el backend vuelve a validar (seguridad). Nunca confiar solo en la validación del navegador.

---

## 🔒 Reglas de seguridad (obligatorias)

### 1. Login sólido

- El login es un **Server Action** que llama a `POST /api/v1/auth/login`; el token que devuelve la API se guarda en una **cookie de sesión**:
  `httpOnly: true`, `secure: true` (producción), `sameSite: "lax"`, `path: "/"`, `maxAge` igual a la expiración del token.
- **Prohibido** guardar el token en `localStorage`, `sessionStorage`, el estado de React, la URL o las props de un Client Component.
- `proxy.ts` redirige a `/login` si no hay cookie, pero **solo como comprobación rápida**: cada página, Server Action y Route Handler protegido **vuelve a verificar la sesión** en el servidor (capa de acceso a datos) antes de leer o modificar datos. Los Server Actions son endpoints públicos: siempre verificar sesión y permiso dentro de ellos.
- Si la API responde `401`, borrar la cookie y redirigir a `/login`.
- Logout: llama a `POST /auth/logout` (revoca el token) **y** borra la cookie.
- **No hay "olvidé mi contraseña"**: el login no muestra ese enlace. Si la API indica `must_change_password`, redirigir a la pantalla de cambio de contraseña antes de permitir cualquier otra cosa.
- Mensaje de error genérico: `Credenciales incorrectas`. No decir si el correo existe.
- El menú y los botones se ocultan según los permisos del usuario (`/auth/me`), pero **la seguridad real la aplica la API**; ocultar un botón no es control de acceso.

### 2. Ningún token ni clave en el código

- La URL de la API y cualquier secreto van en variables de entorno **sin** prefijo `NEXT_PUBLIC_` (ej. `API_URL`), leídas solo en código de servidor.
- **`NEXT_PUBLIC_` solo para valores públicos** (ej. nombre de la app). Todo lo que lleve ese prefijo termina en el JavaScript del navegador.
- `.env.local` nunca se sube a git. `.env.example` solo lleva nombres y valores ficticios.
- Prohibido escribir tokens, claves o contraseñas en código, pruebas, comentarios, documentación o mensajes de commit.
- No imprimir en consola ni en logs el token, la cookie ni datos de pacientes.
- Si encuentras un secreto en el repositorio o en el historial: **detente y avisa**; hay que rotarlo.

### 3. Solo HTTPS

- En producción el sitio se sirve solo por HTTPS (Caddy con Let's Encrypt). HTTP redirige a HTTPS.
- Cookies con `secure: true` en producción.
- Cabecera HSTS (ver regla 7). Nada de recursos cargados por `http://` (contenido mixto).
- En producción la API está en la **red interna de Docker** y no se expone a internet; si algún día se separa, `API_URL` debe ser `https://`.

### 4. Contraseñas con hash

- El frontend **nunca** guarda, cachea ni registra contraseñas: solo las envía una vez a la API (que las hashea) dentro del Server Action.
- Campos con `type="password"` y `autoComplete="current-password"` o `"new-password"`.
- No devolver la contraseña al cliente en errores de validación ni volver a rellenar el campo.

### 5. Limitar peticiones

- El límite real lo aplica la API (login 5/min, API 60/min, reportes 10/min). El frontend:
  - Reenvía la IP real del cliente en `X-Forwarded-For` para que el límite del login sea por persona y no por servidor.
  - Desactiva el botón mientras una acción está en curso (evita dobles envíos).
  - Muestra un mensaje claro al recibir `429` ("Demasiados intentos, espera un momento").
- No hacer peticiones en bucle: el tablero de salas consulta cada 10–15 segundos, no menos.

### 6. Sin modo depuración en producción

- Producción con `next build` + `next start` (nunca `next dev`), `NODE_ENV=production`.
- `productionBrowserSourceMaps: false` (valor por defecto; no activarlo).
- `error.tsx` y `global-error.tsx` muestran mensajes genéricos; **nunca** stack traces, mensajes internos de la API ni datos técnicos.
- Sin `console.log` con datos en el código que se sube.

### 6b. Protección contra XSS

**XSS (Cross-Site Scripting)**: un atacante guarda texto con código (ej. `<script>…</script>` en el nombre de un paciente) y ese código se ejecuta en el navegador de otro usuario cuando la app muestra el dato, pudiendo robar su sesión o actuar en su nombre.

En este frontend:
- React **escapa automáticamente** lo que se muestra con `{variable}`: mostrar datos siempre así.
- **Prohibido `dangerouslySetInnerHTML`**, `eval`, `new Function` e `innerHTML`.
- Enlaces con datos del usuario: validar que empiecen con `https://` o `mailto:`/`tel:`; nunca `javascript:`.
- No construir HTML con strings concatenados.
- La cookie `httpOnly` impide que un script robe el token aunque llegara a ejecutarse.
- Content-Security-Policy (regla 7) como segunda barrera.

### 7. Cabeceras de seguridad

En `next.config.ts` (`headers()`) y/o `proxy.ts`:

| Cabecera | Valor |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'` (con *nonce* generado en `proxy.ts`) |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (solo producción) |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

Además `poweredByHeader: false` en `next.config.ts`. Las páginas con datos de pacientes no se cachean en el navegador (`Cache-Control: no-store`).

### 8. Archivos subidos

Hoy **no hay subida de archivos** en el alcance. Si se agrega:
- `accept` en el `<input type="file">` y validación de tipo y tamaño en el cliente **solo como ayuda**; la validación real es la de la API (tipo por contenido, tamaño máximo, lista blanca).
- El archivo se envía a la API a través de un Server Action o Route Handler (nunca directo del navegador a la API).
- Nunca mostrar un archivo subido como HTML ni usar su nombre original sin escapar.

### 9. Sin paquetes con vulnerabilidades

- Antes de agregar un paquete: comprobar que está mantenido, es conocido y realmente hace falta. Pregunta antes de agregar uno nuevo.
- Ejecutar **`npm audit`** después de instalar o actualizar; si hay vulnerabilidades altas o críticas, no continuar hasta resolverlas.
- `package-lock.json` **siempre** se sube a git. Instalar con `npm ci` en Docker y CI.
- Imagen Docker oficial y con versión fija (`node:22-alpine`), nunca `latest`.
- Activar Dependabot en GitHub.

### 10. Git: nada de commits sin confirmación

- **Nunca** hacer `git commit`, `git push`, crear ramas remotas ni abrir PRs sin que el usuario lo **confirme explícitamente** en ese momento.
- Antes de proponer un commit: mostrar la lista de archivos, un resumen de los cambios y el mensaje propuesto (Conventional Commits: `feat:`, `fix:`, `docs:`…).
- Revisar antes de cada commit que no vaya ningún `.env*` (salvo `.env.example`), llave ni dato real de pacientes.
- Nunca `--force`, `--no-verify` ni reescribir historial sin autorización.

---

## Otras reglas

- **CSRF:** los Server Actions de Next.js comparan `Origin` y `Host`; no desactivar esa protección. Si hay proxy, configurar `serverActions.allowedOrigins` solo con el dominio propio.
- **Datos de pacientes:** no guardarlos en `localStorage` ni en cachés compartidas (`'use cache'`): los datos clínicos se leen por usuario y por petición.
- **Descarga de reportes:** el PDF/Excel se pide desde un Route Handler propio que agrega el token del lado del servidor y devuelve el archivo; el token nunca viaja al navegador.
- **Accesibilidad básica:** etiquetas en todos los campos, foco visible, mensajes de error asociados al campo.

## Antes de dar una tarea por terminada

- [ ] `npm run lint` y `npx tsc --noEmit` sin errores.
- [ ] `npm run build` funciona.
- [ ] `npm audit` sin vulnerabilidades altas o críticas.
- [ ] Ningún token, secreto, `console.log` con datos ni `dangerouslySetInnerHTML` en el diff.
- [ ] Las páginas y acciones nuevas verifican la sesión en el servidor.
- [ ] Si cambió una pantalla o un flujo, se actualizó `Documentación/Propuesta-Clinica.md` (o se avisó al usuario).

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
