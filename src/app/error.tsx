"use client";

/** Generic message only: never show stack traces or API internals (AGENTS.md, rule 6). */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-semibold text-slate-900">Ocurrió un problema</h1>
      <p className="text-sm text-slate-600">No se pudo cargar esta sección. Intente de nuevo en unos segundos.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
      >
        Reintentar
      </button>
    </main>
  );
}
