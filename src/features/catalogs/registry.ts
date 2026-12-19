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
  { slug: "especialidades", label: "Especialidades", description: "Especialidades médicas y las de médico de cabecera.", ready: false },
  { slug: "medicos", label: "Médicos", description: "Médicos internos y externos que refieren pacientes.", ready: false },
  { slug: "salas", label: "Salas", description: "Salas de cada sucursal para las asignaciones.", ready: false },
  { slug: "razones-uso", label: "Razones de uso", description: "Motivo por el que se usa una sala (consulta, curación…).", ready: false },
  { slug: "servicios", label: "Servicios", description: "Servicios que ofrece la clínica y su precio.", ready: false },
  { slug: "tipos-documento", label: "Tipos de documento", description: "DUI, pasaporte y otros documentos de identidad.", ready: false },
  { slug: "aseguradoras", label: "Aseguradoras", description: "Compañías de seguro médico.", ready: false },
  { slug: "medios-contacto", label: "Medios de contacto", description: "Cómo se enteró el paciente de la clínica.", ready: false },
];
