import { z } from "zod";

/** Same rules as the API. The API validates again: these only give faster feedback. */
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Ingrese su correo.").max(255).pipe(z.email("Correo no válido.")),
  password: z.string().min(1, "Ingrese su contraseña.").max(255),
});

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Ingrese su contraseña actual.").max(255),
    password: z
      .string()
      .min(10, "Debe tener al menos 10 caracteres.")
      .max(255)
      .regex(/\p{L}/u, "Debe contener al menos una letra.")
      .regex(/\d/, "Debe contener al menos un número."),
    password_confirmation: z.string(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    path: ["password_confirmation"],
    message: "La confirmación no coincide.",
  })
  .refine((data) => data.password !== data.current_password, {
    path: ["password"],
    message: "Debe ser distinta de la contraseña actual.",
  });
