import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-semibold text-slate-900">Página no encontrada</h1>
      <p className="text-sm text-slate-600">La página que busca no existe o fue movida.</p>
      <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">
        Volver al inicio
      </Link>
    </main>
  );
}
