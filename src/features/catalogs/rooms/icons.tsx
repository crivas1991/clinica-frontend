import {
  Accessibility,
  Baby,
  Bandage,
  Bed,
  Bone,
  Brain,
  Ear,
  Eye,
  HeartPulse,
  type LucideIcon,
  Microscope,
  Smile,
  Stethoscope,
  Syringe,
  Waves,
} from "lucide-react";

/** Same closed list as the API (App\Enums\RoomIcon). */
export const ROOM_ICONS = [
  "stethoscope",
  "tooth",
  "heart",
  "baby",
  "ultrasound",
  "bone",
  "eye",
  "ear",
  "brain",
  "syringe",
  "bandage",
  "bed",
  "microscope",
  "physiotherapy",
] as const;

export type RoomIconName = (typeof ROOM_ICONS)[number];

export const ROOM_ICON_META: Record<RoomIconName, { label: string; Icon: LucideIcon }> = {
  stethoscope: { label: "Consulta general", Icon: Stethoscope },
  tooth: { label: "Dental", Icon: Smile },
  heart: { label: "Cardiología", Icon: HeartPulse },
  baby: { label: "Ginecología / pediatría", Icon: Baby },
  ultrasound: { label: "Ultrasonografía", Icon: Waves },
  bone: { label: "Ortopedia", Icon: Bone },
  eye: { label: "Oftalmología", Icon: Eye },
  ear: { label: "Otorrinolaringología", Icon: Ear },
  brain: { label: "Neurología", Icon: Brain },
  syringe: { label: "Inyecciones / vacunas", Icon: Syringe },
  bandage: { label: "Curaciones", Icon: Bandage },
  bed: { label: "Observación", Icon: Bed },
  microscope: { label: "Laboratorio", Icon: Microscope },
  physiotherapy: { label: "Fisioterapia", Icon: Accessibility },
};

/** Icon of a room; unknown values fall back to the stethoscope. */
export function RoomIcon({ name, className = "size-4" }: { name: string; className?: string }) {
  const { Icon, label } = ROOM_ICON_META[name as RoomIconName] ?? ROOM_ICON_META.stethoscope;
  return <Icon className={className} aria-label={label} role="img" />;
}
