/** Application roles: values as stored by the API, labels as shown to the user. */
export const ROLES = ["admin", "recepcion", "medico"] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  recepcion: "Recepción",
  medico: "Médico",
};

export function roleLabel(role: string | null | undefined): string {
  return role && role in ROLE_LABELS ? ROLE_LABELS[role as Role] : (role ?? "—");
}

/** Admins see every branch; the other roles need at least one assigned. */
export function roleRequiresBranches(role: string | undefined): boolean {
  return role !== undefined && role !== "admin";
}
