import { z } from "zod";

import { ROOM_ICONS } from "./icons";

/** Same rules as the API (which validates again). Shared by the form and the Server Actions. */
const roomFields = {
  branch_id: z.number({ message: "Elija la sucursal." }).int().positive("Elija la sucursal."),
  name: z.string().trim().min(2, "Ingrese el nombre de la sala.").max(80),
  specialty_id: z.number().int().positive().nullable(),
  icon: z.enum(ROOM_ICONS, { message: "Elija un ícono." }),
  sort_order: z.number({ message: "Ingrese el orden." }).int("Use un número entero.").min(0, "Mínimo 0.").max(999, "Máximo 999."),
};

export const createRoomSchema = z.object(roomFields);

export const updateRoomSchema = z.object({ ...roomFields, is_active: z.boolean() });
