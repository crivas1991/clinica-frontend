/**
 * Catalogs shown on /catalogos. Each one is enabled here when its screens exist.
 * URLs are in Spanish (what the user sees); the API routes are in English.
 */
export type CatalogEntry = {
  slug: string;
  label: string;
  description: string;
  ready: boolean;
};

export const CATALOGS: CatalogEntry[] = [
  { slug: "sucursales", label: "Sucursales", description: "Sedes de la clínica, su ubicación y teléfono.", ready: true },
  { slug: "especialidades", label: "Especialidades", description: "Especialidades médicas y las de médico de cabecera.", ready: true },
  { slug: "medicos", label: "Médicos", description: "Médicos internos y externos que refieren pacientes.", ready: true },
  { slug: "salas", label: "Salas", description: "Salas de cada sucursal para las asignaciones.", ready: true },
  { slug: "razones-uso", label: "Razones de uso", description: "Motivo por el que se usa una sala (consulta, curación…).", ready: true },
  { slug: "servicios", label: "Servicios", description: "Servicios que ofrece la clínica y su precio.", ready: true },
  { slug: "tipos-documento", label: "Tipos de documento", description: "DUI, pasaporte y otros documentos de identidad.", ready: true },
  { slug: "medicamentos", label: "Medicamentos", description: "Medicamentos y su presentación, para las recetas.", ready: true },
  { slug: "aseguradoras", label: "Aseguradoras", description: "Compañías de seguro médico.", ready: true },
  { slug: "medios-contacto", label: "Medios de contacto", description: "Cómo se enteró el paciente de la clínica.", ready: true },
];
