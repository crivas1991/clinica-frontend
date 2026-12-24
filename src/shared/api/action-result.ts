import { z } from "zod";

import { ApiError } from "./errors";

/**
 * Result returned by Server Actions called from React Hook Form. Never includes passwords or tokens.
 */
export type ActionResult = {
  ok: boolean;
  message?: string;
  /** Errors per form field (Laravel keys such as "branch_ids.0" are folded into "branch_ids"). */
  fieldErrors?: Record<string, string[]>;
};

export const UNAVAILABLE_MESSAGE = "El servicio no está disponible en este momento.";

/** Converts an API error into something the form can show. 401 is handled before calling this. */
export function toActionError(error: unknown): ActionResult {
  if (!(error instanceof ApiError)) return { ok: false, message: UNAVAILABLE_MESSAGE };

  if (error.isValidation) {
    const fieldErrors: Record<string, string[]> = {};
    for (const [key, messages] of Object.entries(error.fieldErrors)) {
      const field = key.split(".")[0];
      fieldErrors[field] = [...(fieldErrors[field] ?? []), ...messages];
    }
    return { ok: false, message: "Revise los campos marcados.", fieldErrors };
  }

  if (error.isTooManyRequests) {
    return { ok: false, message: "Demasiadas solicitudes. Espere un momento e intente de nuevo." };
  }

  // A bare 403 (abort(403)) comes without a message: always explain it.
  if (error.status === 403) return FORBIDDEN_RESULT;

  return { ok: false, message: error.message || UNAVAILABLE_MESSAGE };
}

/** Converts a failed zod validation (Server Action input) into a form result. */
export function fromZodError(error: z.ZodError): ActionResult {
  return {
    ok: false,
    message: "Revise los campos marcados.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
  };
}

export const FORBIDDEN_RESULT: ActionResult = { ok: false, message: "No tiene permiso para realizar esta acción." };
