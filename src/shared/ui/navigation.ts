/**
 * Side menu. URLs are in Spanish (what the user sees); the code is in English.
 * `ready: false` items are shown disabled until their module exists.
 */
export type NavItem = {
  label: string;
  href: string;
  ready: boolean;
  /** Only shown to users with this permission. */
  permission?: string;
};

export type NavSection = { title?: string; items: NavItem[] };

export const navigation: NavSection[] = [
  {
    items: [{ label: "Inicio", href: "/", ready: true }],
  },
  {
    title: "Pacientes",
    items: [
      { label: "Registrar paciente", href: "/pacientes/nuevo", ready: true, permission: "patients.manage" },
      { label: "Buscar paciente", href: "/pacientes", ready: true },
    ],
  },
  {
    title: "Atención",
    items: [
      { label: "Asignaciones", href: "/asignaciones", ready: false },
      { label: "Procedimientos", href: "/procedimientos", ready: false },
      { label: "Agenda de citas", href: "/agenda", ready: false },
    ],
  },
  {
    title: "Administración",
    items: [
      { label: "Reportes", href: "/reportes/servicios-realizados", ready: false },
      { label: "Inventario", href: "/inventario", ready: false },
      { label: "Catálogos", href: "/catalogos", ready: true },
      { label: "Usuarios", href: "/usuarios", ready: true, permission: "users.manage" },
      { label: "Configuración", href: "/configuracion", ready: true, permission: "settings.manage" },
    ],
  },
  {
    items: [{ label: "Cambiar contraseña", href: "/cambiar-contrasena", ready: true }],
  },
];
