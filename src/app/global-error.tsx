"use client";

/** Last-resort error screen (replaces the root layout). Generic message only. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es">
      <body>
        <main>
          <h1>Ocurrió un problema</h1>
          <p>La aplicación no pudo cargarse. Intente de nuevo.</p>
          <button type="button" onClick={reset}>
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
