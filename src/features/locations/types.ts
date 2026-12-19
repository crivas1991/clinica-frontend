import { z } from "zod";

export const districtSchema = z.object({
  id: z.number(),
  name: z.string(),
  municipality: z.string(),
});

export const departmentSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  districts: z.array(districtSchema),
});

export type District = z.infer<typeof districtSchema>;
export type Department = z.infer<typeof departmentSchema>;
