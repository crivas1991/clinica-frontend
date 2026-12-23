"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  Controller,
  get,
  useForm,
  useWatch,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Department } from "@/features/locations/types";
import { ageFromBirthDate, todayIso } from "@/shared/lib/format";
import {
  formatNit,
  maskGuardianDocument,
  maskWithExample,
} from "@/shared/lib/masks";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import {
  createPatientAction,
  updatePatientAction,
  type PatientActionResult,
} from "../actions";
import type { PatientPayload } from "../schemas";
import {
  ADULT_AGE,
  GUARDIAN_LABELS,
  GUARDIAN_RELATIONSHIPS,
  SEX_LABELS,
  type DoctorOption,
  type GuardianRelationship,
  type Patient,
  type PatientFormOptions,
} from "../types";
import { ReferringDoctorDialog } from "./ReferringDoctorDialog";

const NONE = "none";
const PHONE = /^[0-9+\-\s()]*$/;
const PHONE_MESSAGE = "Solo números, espacios, guiones, paréntesis y +.";
const EMAIL = z.email();

// ---- Form values (strings, as the inputs hold them) --------------------------------------------

const guardianValues = z.object({
  full_name: z.string(),
  document_number: z.string(),
  email: z.string(),
  home_phone: z.string(),
  mobile_phone: z.string(),
  work_phone: z.string(),
});

type GuardianValues = z.infer<typeof guardianValues>;

const EMPTY_GUARDIAN: GuardianValues = {
  full_name: "",
  document_number: "",
  email: "",
  home_phone: "",
  mobile_phone: "",
  work_phone: "",
};

/** Primary care doctors keyed "s{specialtyId}" (a numeric key would become an array index). */
const specialtyKey = (id: number) => `s${id}`;

function makeFormSchema(options: PatientFormOptions) {
  // Sections disabled in Configuración → Pacientes are not validated (the API ignores them too).
  const flags = options.patient_form;
  return z
    .object({
      first_name: z.string(),
      last_name: z.string(),
      birth_date: z.string(),
      sex: z.string(),
      referred_by_doctor_id: z.string(),
      department_id: z.string(),
      district_id: z.string(),
      address: z.string(),
      document_type_id: z.string(),
      document_number: z.string(),
      email: z.string(),
      home_phone: z.string(),
      mobile_phone: z.string(),
      work_phone: z.string(),
      primary_doctors: z.record(z.string(), z.string()),
      guardians: z.object({
        mother: guardianValues,
        father: guardianValues,
        guardian: guardianValues,
      }),
      billing: z.object({
        nit: z.string(),
        nrc: z.string(),
        business_name: z.string(),
        economic_activity: z.string(),
        address: z.string(),
      }),
      has_insurance: z.boolean(),
      insurance: z.object({
        insurer_id: z.string(),
        policy_number: z.string(),
        card_number: z.string(),
        policyholder: z.string(),
      }),
      referral_source_ids: z.array(z.number()),
      referral_source_detail: z.string(),
    })
    .superRefine((values, ctx) => {
      const issue = (path: (string | number)[], message: string) =>
        ctx.addIssue({ code: "custom", path, message });

      if (values.first_name.trim().length < 2)
        issue(["first_name"], "Ingrese los nombres.");
      if (values.last_name.trim().length < 2)
        issue(["last_name"], "Ingrese los apellidos.");
      if (!values.sex) issue(["sex"], "Elija el sexo.");

      const age = ageFromBirthDate(values.birth_date);
      if (age === null)
        issue(["birth_date"], "Ingrese una fecha de nacimiento válida.");
      else if (values.birth_date > todayIso())
        issue(["birth_date"], "La fecha no puede ser futura.");

      const hasType = values.document_type_id !== NONE;
      const number = values.document_number.trim();
      if (age !== null && age >= ADULT_AGE && (!hasType || !number)) {
        issue(
          [hasType ? "document_number" : "document_type_id"],
          "Obligatorio para mayores de 18 años.",
        );
      } else if (number && !hasType) {
        issue(["document_type_id"], "Elija el tipo de documento.");
      } else if (hasType && !number && age !== null && age < ADULT_AGE) {
        issue(
          ["document_number"],
          "Ingrese el número o deje el tipo en «Sin documento».",
        );
      }
      const type = options.document_types.find(
        (item) => String(item.id) === values.document_type_id,
      );
      if (
        type?.format &&
        number &&
        !matchesFormat(type.format, number.toUpperCase().replace(/\s+/g, ""))
      ) {
        issue(
          ["document_number"],
          `No tiene el formato de ${type.name}${type.format_example ? ` (ej. ${type.format_example})` : ""}.`,
        );
      }

      if (values.email.trim() && !EMAIL.safeParse(values.email.trim()).success)
        issue(["email"], "Correo no válido.");
      for (const field of [
        "home_phone",
        "mobile_phone",
        "work_phone",
      ] as const) {
        if (field === "work_phone" && !flags.work_phone) continue;
        if (!PHONE.test(values[field])) issue([field], PHONE_MESSAGE);
      }

      if (age !== null && age < ADULT_AGE) {
        const filled = GUARDIAN_RELATIONSHIPS.filter((relationship) =>
          isFilled(values.guardians[relationship]),
        );
        if (filled.length === 0)
          issue(
            ["guardians", "mother", "full_name"],
            "Ingrese al menos un responsable (madre, padre o tutor).",
          );
        for (const relationship of filled) {
          const guardian = values.guardians[relationship];
          const path = (field: string) => ["guardians", relationship, field];
          if (guardian.full_name.trim().length < 3)
            issue(path("full_name"), "Ingrese el nombre completo.");
          if (!guardian.document_number.trim())
            issue(path("document_number"), "Ingrese el documento (DUI).");
          if (
            !guardian.home_phone.trim() &&
            !guardian.mobile_phone.trim() &&
            !(flags.work_phone && guardian.work_phone.trim())
          ) {
            issue(path("mobile_phone"), "Ingrese al menos un teléfono.");
          }
          for (const field of [
            "home_phone",
            "mobile_phone",
            "work_phone",
          ] as const) {
            if (!PHONE.test(guardian[field])) issue(path(field), PHONE_MESSAGE);
          }
          if (
            guardian.email.trim() &&
            !EMAIL.safeParse(guardian.email.trim()).success
          )
            issue(path("email"), "Correo no válido.");
        }
      }

      if (
        flags.insurance &&
        values.has_insurance &&
        values.insurance.insurer_id === NONE
      )
        issue(["insurance", "insurer_id"], "Elija la aseguradora.");

      const needsDetail =
        flags.referral_sources &&
        options.referral_sources.some(
          (source) =>
            source.requires_detail &&
            values.referral_source_ids.includes(source.id),
        );
      if (needsDetail && !values.referral_source_detail.trim())
        issue(["referral_source_detail"], "Indique el detalle.");
    });
}

type FormValues = z.infer<ReturnType<typeof makeFormSchema>>;

/** Client-side hint only (JS and PCRE differ a little): the API validates the format for real. */
function matchesFormat(format: string, value: string): boolean {
  try {
    return new RegExp(format, "u").test(value);
  } catch {
    return true;
  }
}

/** Message of a nested field error ("guardians.mother.full_name"). */
function errorMessage(
  errors: FieldErrors<FormValues>,
  path: string,
): string | undefined {
  const error: unknown = get(errors, path);
  return typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
    ? error.message
    : undefined;
}

/**
 * Applies a mask to a registered input: the DOM value is rewritten before React Hook Form reads
 * it, so what is shown and what is stored are the same.
 */
function withFormat<T extends ReturnType<UseFormRegister<FormValues>>>(
  field: T,
  format?: (value: string) => string,
  formatOnBlur?: (value: string) => string,
): T {
  if (!format && !formatOnBlur) return field;
  return {
    ...field,
    onChange: (event: { target: HTMLInputElement }) => {
      if (format) event.target.value = format(event.target.value);
      return field.onChange(event);
    },
    onBlur: (event: { target: HTMLInputElement }) => {
      if (formatOnBlur) {
        event.target.value = formatOnBlur(event.target.value);
        void field.onChange(event);
      }
      return field.onBlur(event);
    },
  };
}

function isFilled(guardian: GuardianValues): boolean {
  return Object.values(guardian).some((value) => value.trim() !== "");
}

const text = (value: string) => value.trim() || null;
const toId = (value: string) =>
  value && value !== NONE ? Number(value) : null;

function toPayload(
  values: FormValues,
  isMinor: boolean,
  registeredBranchId?: number,
): PatientPayload {
  const billing = {
    nit: text(values.billing.nit),
    nrc: text(values.billing.nrc),
    business_name: text(values.billing.business_name),
    economic_activity: text(values.billing.economic_activity),
    address: text(values.billing.address),
  };

  return {
    first_name: toUpperName(values.first_name.trim()),
    last_name: toUpperName(values.last_name.trim()),
    birth_date: values.birth_date,
    sex: values.sex as "F" | "M",
    referred_by_doctor_id: toId(values.referred_by_doctor_id),
    district_id: toId(values.district_id),
    address: text(values.address),
    document_type_id: text(values.document_number)
      ? toId(values.document_type_id)
      : null,
    document_number: text(values.document_number),
    email: text(values.email),
    home_phone: text(values.home_phone),
    mobile_phone: text(values.mobile_phone),
    work_phone: text(values.work_phone),
    ...(registeredBranchId ? { registered_branch_id: registeredBranchId } : {}),
    primary_doctors: Object.entries(values.primary_doctors)
      .filter(([, doctorId]) => doctorId && doctorId !== NONE)
      .map(([key, doctorId]) => ({
        specialty_id: Number(key.slice(1)),
        doctor_id: Number(doctorId),
      })),
    // Adults: the guardians stored while they were minors are kept by the API.
    guardians: isMinor
      ? GUARDIAN_RELATIONSHIPS.filter((relationship) =>
          isFilled(values.guardians[relationship]),
        ).map((relationship) => {
          const guardian = values.guardians[relationship];
          return {
            relationship,
            full_name: guardian.full_name.trim(),
            document_number: guardian.document_number.trim(),
            email: text(guardian.email),
            home_phone: text(guardian.home_phone),
            mobile_phone: text(guardian.mobile_phone),
            work_phone: text(guardian.work_phone),
          };
        })
      : [],
    billing: Object.values(billing).some(Boolean) ? billing : null,
    insurance: values.has_insurance
      ? {
          insurer_id: Number(values.insurance.insurer_id),
          policy_number: text(values.insurance.policy_number),
          card_number: text(values.insurance.card_number),
          policyholder: text(values.insurance.policyholder),
        }
      : null,
    referral_source_ids: values.referral_source_ids,
    referral_source_detail: text(values.referral_source_detail),
  };
}

function defaultValues(
  options: PatientFormOptions,
  patient: Patient | undefined,
  location: { departmentId?: number; districtId?: number },
): FormValues {
  const guardians = Object.fromEntries(
    GUARDIAN_RELATIONSHIPS.map((relationship) => {
      const stored = patient?.guardians.find(
        (guardian) => guardian.relationship === relationship,
      );
      return [
        relationship,
        stored
          ? {
              full_name: stored.full_name,
              document_number: stored.document_number ?? "",
              email: stored.email ?? "",
              home_phone: stored.home_phone ?? "",
              mobile_phone: stored.mobile_phone ?? "",
              work_phone: stored.work_phone ?? "",
            }
          : EMPTY_GUARDIAN,
      ];
    }),
  ) as FormValues["guardians"];

  const departmentId = patient
    ? patient.district?.department.id
    : location.departmentId;
  const districtId = patient ? patient.district?.id : location.districtId;

  return {
    first_name: patient?.first_name ?? "",
    last_name: patient?.last_name ?? "",
    birth_date: patient?.birth_date ?? "",
    sex: patient?.sex ?? "",
    referred_by_doctor_id: patient?.referred_by
      ? String(patient.referred_by.id)
      : NONE,
    department_id: departmentId ? String(departmentId) : "",
    district_id: districtId ? String(districtId) : NONE,
    address: patient?.address ?? "",
    document_type_id: patient?.document_type
      ? String(patient.document_type.id)
      : patient
        ? NONE
        : String(options.document_types[0]?.id ?? NONE),
    document_number: patient?.document_number ?? "",
    email: patient?.email ?? "",
    home_phone: patient?.home_phone ?? "",
    mobile_phone: patient?.mobile_phone ?? "",
    work_phone: patient?.work_phone ?? "",
    primary_doctors: Object.fromEntries(
      options.primary_care_specialties.map((specialty) => {
        const stored = patient?.primary_doctors.find(
          (item) => item.specialty.id === specialty.id,
        );
        return [
          specialtyKey(specialty.id),
          stored ? String(stored.doctor.id) : NONE,
        ];
      }),
    ),
    guardians,
    billing: {
      nit: patient?.billing?.nit ?? "",
      nrc: patient?.billing?.nrc ?? "",
      business_name: patient?.billing?.business_name ?? "",
      economic_activity: patient?.billing?.economic_activity ?? "",
      address: patient?.billing?.address ?? "",
    },
    has_insurance: Boolean(patient?.insurance),
    insurance: {
      insurer_id: patient?.insurance
        ? String(patient.insurance.insurer.id)
        : NONE,
      policy_number: patient?.insurance?.policy_number ?? "",
      card_number: patient?.insurance?.card_number ?? "",
      policyholder: patient?.insurance?.policyholder ?? "",
    },
    // New record: the sources marked "por defecto" (Referencia Familiar) start selected.
    referral_source_ids: patient
      ? patient.referral_sources.map((source) => source.id)
      : options.referral_sources
          .filter((source) => source.is_default)
          .map((source) => source.id),
    referral_source_detail: patient?.referral_source_detail ?? "",
  };
}

/**
 * Options of the current record that are no longer active (doctor, insurer, document type,
 * referral source) are added so editing does not force a change.
 */
function withCurrent<T extends { id: number }>(
  list: T[],
  current: T | null | undefined,
): T[] {
  return current && !list.some((item) => item.id === current.id)
    ? [...list, current]
    : list;
}

// ---- Component -------------------------------------------------------------------------------

type Props = {
  options: PatientFormOptions;
  doctors: DoctorOption[];
  departments: Department[];
  patient?: Patient;
  /** New record: branch where it is registered (the one chosen in the header) and its location. */
  branch?: {
    id: number;
    name: string;
    departmentId?: number;
    districtId?: number;
  };
  canReferDoctors: boolean;
};

export function PatientForm({
  options: baseOptions,
  doctors: baseDoctors,
  departments,
  patient,
  branch,
  canReferDoctors,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [doctors, setDoctors] = useState(baseDoctors);
  const isEdit = Boolean(patient);

  const options = useMemo<PatientFormOptions>(() => {
    const currentType = patient?.document_type
      ? {
          ...patient.document_type,
          format: null,
          format_example: null,
          name: `${patient.document_type.name} (inactivo)`,
        }
      : null;
    const currentInsurer = patient?.insurance
      ? {
          id: patient.insurance.insurer.id,
          name: `${patient.insurance.insurer.name} (inactiva)`,
        }
      : null;
    let sources = baseOptions.referral_sources;
    for (const source of patient?.referral_sources ?? []) {
      sources = withCurrent(sources, {
        ...source,
        name: `${source.name} (inactivo)`,
        is_default: false,
      });
    }
    return {
      ...baseOptions,
      document_types: withCurrent(baseOptions.document_types, currentType),
      insurers: withCurrent(baseOptions.insurers, currentInsurer),
      referral_sources: sources,
    };
  }, [baseOptions, patient]);

  const doctorList = useMemo(() => {
    let list = withCurrent(
      doctors,
      patient?.referred_by
        ? {
            ...patient.referred_by,
            full_name: `${patient.referred_by.full_name} (inactivo)`,
            type: "external" as const,
            specialty_id: null,
          }
        : null,
    );
    for (const item of patient?.primary_doctors ?? []) {
      list = withCurrent(list, {
        id: item.doctor.id,
        full_name: `${item.doctor.full_name} (inactivo)`,
        type: "internal",
        specialty_id: item.specialty.id,
      });
    }
    return list;
  }, [doctors, patient]);

  const formSchema = useMemo(() => makeFormSchema(options), [options]);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: defaultValues(options, patient, {
      departmentId: branch?.departmentId,
      districtId: branch?.districtId,
    }),
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    formState,
  } = form;
  const errors = formState.errors;
  const err = (path: string): string | undefined => errorMessage(errors, path);

  const birthDate = useWatch({ control, name: "birth_date" });
  const age = ageFromBirthDate(birthDate);
  const isMinor = age !== null && age < ADULT_AGE;
  const departmentId = useWatch({ control, name: "department_id" });
  const documentTypeId = useWatch({ control, name: "document_type_id" });
  const hasInsurance = useWatch({ control, name: "has_insurance" });
  const flags = options.patient_form;
  const selectedSources = useWatch({ control, name: "referral_source_ids" });

  const districts =
    departments.find((department) => String(department.id) === departmentId)
      ?.districts ?? [];
  const documentType = options.document_types.find(
    (type) => String(type.id) === documentTypeId,
  );
  const needsDetail = options.referral_sources.some(
    (source) => source.requires_detail && selectedSources.includes(source.id),
  );

  const onSubmit = handleSubmit((values) => {
    const payload = toPayload(values, isMinor, isEdit ? undefined : branch?.id);
    startTransition(async () => {
      const result: PatientActionResult = isEdit
        ? await updatePatientAction(patient?.id, payload)
        : await createPatientAction(payload);

      if (!result.ok) {
        showServerErrors(result);
        return;
      }

      toast.success(
        isEdit ? "Expediente actualizado." : "Paciente registrado.",
      );
      router.push(`/pacientes/${result.id ?? patient?.id}`);
      router.refresh();
    });
  });

  function showServerErrors(result: PatientActionResult) {
    const simple = new Set([
      "first_name",
      "last_name",
      "birth_date",
      "sex",
      "referred_by_doctor_id",
      "district_id",
      "address",
      "document_type_id",
      "document_number",
      "email",
      "home_phone",
      "mobile_phone",
      "work_phone",
      "referral_source_detail",
    ]);
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
      // Nested sections arrive folded ("guardians.0.x" → "guardians"): shown at the section.
      setError(
        simple.has(field)
          ? (field as keyof FormValues)
          : (`root.${field}` as `root.${string}`),
        { message: messages[0] },
      );
    }

    if (result.existing) {
      const existing = result.existing;
      toast.error(
        `El documento ya pertenece a ${existing.full_name} (Exp# ${existing.record_number}).`,
        {
          action: {
            label: "Abrir expediente",
            onClick: () => router.push(`/pacientes/${existing.id}`),
          },
          duration: 15000,
        },
      );
      return;
    }
    toast.error(result.message ?? "No se pudo guardar.");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-5xl space-y-6">
      {/* ---- Patient ---- */}
      <Section
        title="Información del paciente"
        description={
          branch && !isEdit ? `Se registra en ${branch.name}.` : undefined
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="first_name"
            className="uppercase"
            formatOnBlur={toUpperName}
            label="Nombres"
            error={err("first_name")}
            register={register}
            maxLength={100}
            autoComplete="off"
          />
          <TextField
            id="last_name"
            className="uppercase"
            formatOnBlur={toUpperName}
            label="Apellidos"
            error={err("last_name")}
            register={register}
            maxLength={100}
            autoComplete="off"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-[12rem_6rem_12rem_1fr]">
          <FormField
            id="birth_date"
            label="Fecha de nacimiento"
            error={err("birth_date")}
          >
            <Input
              id="birth_date"
              type="date"
              max={todayIso()}
              min="1900-01-01"
              aria-invalid={Boolean(err("birth_date"))}
              {...register("birth_date")}
            />
          </FormField>
          <div className="space-y-1.5">
            <span className="text-sm font-medium">Edad</span>
            <p className="flex h-9 items-center text-sm" aria-live="polite">
              {age === null ? "—" : `${age} ${age === 1 ? "año" : "años"}`}
            </p>
          </div>
          <FormField id="sex" label="Sexo" error={err("sex")}>
            <Controller
              control={control}
              name="sex"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="sex"
                    className="w-full"
                    aria-invalid={Boolean(err("sex"))}
                  >
                    <SelectValue placeholder="Elegir" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SEX_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          {flags.referred_by && (
            <FormField
              id="referred_by_doctor_id"
              label="Referido por (opcional)"
              error={err("referred_by_doctor_id")}
            >
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="referred_by_doctor_id"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="referred_by_doctor_id"
                        className="w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Nadie</SelectItem>
                        {doctorList.map((doctor) => (
                          <SelectItem key={doctor.id} value={String(doctor.id)}>
                            {doctor.full_name}
                            {doctor.type === "external" && (
                              <span className="text-muted-foreground">
                                {" "}
                                · externo
                              </span>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {canReferDoctors && (
                  <ReferringDoctorDialog
                    onCreated={(doctor) => {
                      setDoctors((list) => [
                        ...list,
                        { ...doctor, type: "external", specialty_id: null },
                      ]);
                      setValue("referred_by_doctor_id", String(doctor.id));
                    }}
                  />
                )}
              </div>
            </FormField>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-[12rem_1fr_1fr]">
          <FormField
            id="document_type_id"
            label={
              isMinor ? "Tipo de documento (opcional)" : "Tipo de documento"
            }
            error={err("document_type_id")}
          >
            <Controller
              control={control}
              name="document_type_id"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    const example = options.document_types.find(
                      (type) => String(type.id) === value,
                    )?.format_example;
                    setValue(
                      "document_number",
                      maskWithExample(getValues("document_number"), example),
                    );
                  }}
                >
                  <SelectTrigger
                    id="document_type_id"
                    className="w-full"
                    aria-invalid={Boolean(err("document_type_id"))}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Sin documento</SelectItem>
                    {options.document_types.map((type) => (
                      <SelectItem key={type.id} value={String(type.id)}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <FormField
            id="document_number"
            label={
              isMinor ? "Número de documento (opcional)" : "Número de documento"
            }
            error={err("document_number")}
            hint={
              documentType?.format_example
                ? `Escriba solo números y letras; los guiones se agregan solos. Ej. ${documentType.format_example}`
                : isMinor
                  ? "Un menor puede no tener documento."
                  : undefined
            }
          >
            <Input
              id="document_number"
              autoComplete="off"
              maxLength={30}
              className="uppercase"
              disabled={documentTypeId === NONE}
              aria-invalid={Boolean(err("document_number"))}
              aria-describedby={fieldDescribedBy("document_number", {
                error: err("document_number"),
                hint: documentType?.format_example || isMinor,
              })}
              {...withFormat(register("document_number"), (value) =>
                maskWithExample(value, documentType?.format_example),
              )}
            />
          </FormField>
          <TextField
            id="email"
            label="Correo (opcional)"
            type="email"
            error={err("email")}
            register={register}
            maxLength={255}
            autoComplete="off"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            id="mobile_phone"
            label="Celular"
            type="tel"
            error={err("mobile_phone")}
            register={register}
            maxLength={20}
            placeholder="7000-0000"
          />
          <TextField
            id="home_phone"
            label="Teléfono de casa"
            type="tel"
            error={err("home_phone")}
            register={register}
            maxLength={20}
          />
          {flags.work_phone && (
            <TextField
              id="work_phone"
              label="Teléfono de oficina"
              type="tel"
              error={err("work_phone")}
              register={register}
              maxLength={20}
            />
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_2fr]">
          <FormField
            id="department_id"
            label="Departamento"
            error={err("department_id")}
          >
            <Controller
              control={control}
              name="department_id"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    setValue("district_id", NONE);
                  }}
                >
                  <SelectTrigger id="department_id" className="w-full">
                    <SelectValue placeholder="Elegir departamento" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((department) => (
                      <SelectItem
                        key={department.id}
                        value={String(department.id)}
                      >
                        {department.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <FormField
            id="district_id"
            label="Distrito"
            error={err("district_id")}
          >
            <Controller
              control={control}
              name="district_id"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={districts.length === 0}
                >
                  <SelectTrigger id="district_id" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Sin especificar</SelectItem>
                    {districts.map((district) => (
                      <SelectItem key={district.id} value={String(district.id)}>
                        {district.name}{" "}
                        <span className="text-muted-foreground">
                          · {district.municipality}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <TextField
            id="address"
            label="Dirección (opcional)"
            error={err("address")}
            register={register}
            maxLength={255}
            autoComplete="off"
          />
        </div>
      </Section>

      {/* ---- Guardians ---- */}
      {isMinor ? (
        <Section
          title="Madre, padre o responsable"
          description="Paciente menor de 18 años: ingrese al menos un responsable con nombre, documento y un teléfono."
          error={err("root.guardians")}
        >
          {GUARDIAN_RELATIONSHIPS.map((relationship) => (
            <GuardianFields
              key={relationship}
              relationship={relationship}
              register={register}
              errors={errors}
              showWorkPhone={flags.work_phone}
            />
          ))}
        </Section>
      ) : (
        patient &&
        patient.guardians.length > 0 && (
          <Section
            title="Madre, padre o responsable"
            description="Registrados cuando era menor de edad. Solo lectura."
          >
            <ul className="space-y-1 text-sm">
              {patient.guardians.map((guardian) => (
                <li key={guardian.relationship}>
                  <span className="font-medium">
                    {guardian.relationship_label}:
                  </span>{" "}
                  {guardian.full_name}
                  {guardian.document_number && ` · ${guardian.document_number}`}
                </li>
              ))}
            </ul>
          </Section>
        )
      )}

      {/* ---- Primary care doctors ---- */}
      {flags.primary_doctors && options.primary_care_specialties.length > 0 && (
        <Section
          title="Médicos de cabecera"
          description="Opcional: un médico por especialidad."
          error={err("root.primary_doctors")}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {options.primary_care_specialties.map((specialty) => {
              const key = specialtyKey(specialty.id);
              const candidates = doctorList.filter(
                (doctor) =>
                  doctor.type === "internal" &&
                  doctor.specialty_id === specialty.id,
              );
              return (
                <FormField
                  key={specialty.id}
                  id={`primary_${specialty.id}`}
                  label={specialty.name}
                >
                  <Controller
                    control={control}
                    name={`primary_doctors.${key}`}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={candidates.length === 0}
                      >
                        <SelectTrigger
                          id={`primary_${specialty.id}`}
                          className="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>
                            {candidates.length
                              ? "Ninguno"
                              : "Sin médicos de esta especialidad"}
                          </SelectItem>
                          {candidates.map((doctor) => (
                            <SelectItem
                              key={doctor.id}
                              value={String(doctor.id)}
                            >
                              {doctor.full_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>
              );
            })}
          </div>
        </Section>
      )}

      {/* ---- Insurance ---- */}
      {flags.insurance && (
        <Section
          title="Seguro médico"
          description="Opcional."
          error={err("root.insurance")}
        >
          <Controller
            control={control}
            name="has_insurance"
            render={({ field }) => (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="has_insurance"
                  checked={field.value}
                  onCheckedChange={(value) => field.onChange(value === true)}
                />
                <Label htmlFor="has_insurance" className="font-normal">
                  Tiene seguro médico
                </Label>
              </div>
            )}
          />
          {hasInsurance && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField
                id="insurer_id"
                label="Aseguradora"
                error={err("insurance.insurer_id")}
              >
                <Controller
                  control={control}
                  name="insurance.insurer_id"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="insurer_id"
                        className="w-full"
                        aria-invalid={Boolean(err("insurance.insurer_id"))}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Elegir</SelectItem>
                        {options.insurers.map((insurer) => (
                          <SelectItem
                            key={insurer.id}
                            value={String(insurer.id)}
                          >
                            {insurer.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <TextField
                id="insurance.policy_number"
                label="N.º de póliza"
                error={err("insurance.policy_number")}
                register={register}
                maxLength={50}
                autoComplete="off"
              />
              <TextField
                id="insurance.card_number"
                label="N.º de carné"
                error={err("insurance.card_number")}
                register={register}
                maxLength={50}
                autoComplete="off"
              />
              <TextField
                id="insurance.policyholder"
                label="Titular (si es otra persona)"
                error={err("insurance.policyholder")}
                register={register}
                maxLength={200}
                autoComplete="off"
              />
            </div>
          )}
        </Section>
      )}

      {/* ---- Billing ---- */}
      {flags.billing && (
        <Section
          title="Datos de facturación"
          description="Opcional: solo si pide factura de crédito fiscal."
          error={err("root.billing")}
        >
          <div className="grid gap-4 sm:grid-cols-[12rem_10rem_1fr]">
            <TextField
              id="billing.nit"
              label="NIT"
              error={err("billing.nit")}
              register={register}
              maxLength={17}
              placeholder="06140101901011"
              autoComplete="off"
              formatOnBlur={formatNit}
            />
            <TextField
              id="billing.nrc"
              label="NRC"
              error={err("billing.nrc")}
              register={register}
              maxLength={10}
              placeholder="123456-7"
              autoComplete="off"
            />
            <TextField
              id="billing.business_name"
              label="Razón social"
              error={err("billing.business_name")}
              register={register}
              maxLength={200}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="billing.economic_activity"
              label="Giro"
              error={err("billing.economic_activity")}
              register={register}
              maxLength={200}
              autoComplete="off"
            />
            <TextField
              id="billing.address"
              label="Dirección de facturación"
              error={err("billing.address")}
              register={register}
              maxLength={255}
              autoComplete="off"
            />
          </div>
        </Section>
      )}

      {/* ---- Referral sources ---- */}
      {flags.referral_sources && (
        <Section
          title="¿Cómo se enteró de nosotros?"
          description="Opcional. Puede marcar varios."
          error={err("root.referral_source_ids")}
        >
          <Controller
            control={control}
            name="referral_source_ids"
            render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {options.referral_sources.map((source) => (
                  <div key={source.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`source_${source.id}`}
                      checked={field.value.includes(source.id)}
                      onCheckedChange={(checked) =>
                        field.onChange(
                          checked === true
                            ? [...field.value, source.id]
                            : field.value.filter(
                                (value) => value !== source.id,
                              ),
                        )
                      }
                    />
                    <Label
                      htmlFor={`source_${source.id}`}
                      className="font-normal"
                    >
                      {source.name}
                    </Label>
                  </div>
                ))}
              </div>
            )}
          />
          {needsDetail && (
            <div className="max-w-md">
              <TextField
                id="referral_source_detail"
                label="Detalle"
                error={err("referral_source_detail")}
                register={register}
                maxLength={150}
                placeholder="Ej. feria de salud"
                autoComplete="off"
              />
            </div>
          )}
        </Section>
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending
            ? "Guardando…"
            : isEdit
              ? "Guardar cambios"
              : "Registrar paciente"}
        </Button>
        <Link
          href={patient ? `/pacientes/${patient.id}` : "/pacientes"}
          className={buttonVariants({ variant: "ghost" })}
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}

// ---- Small pieces ----------------------------------------------------------------------------

function Section({
  title,
  description,
  error,
  children,
}: {
  title: string;
  description?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-lg border bg-white p-6">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
        {error && (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  error?: string;
  register: UseFormRegister<FormValues>;
  type?: string;
  maxLength?: number;
  placeholder?: string;
  autoComplete?: string;
  /** Rewrites the value while typing (masks). */
  format?: (value: string) => string;
  /** Rewrites the value when leaving the field. */
  formatOnBlur?: (value: string) => string;
  className?: string;
};

/** Patient names are stored in capitals (the API converts them too). */
const toUpperName = (value: string) => value.toLocaleUpperCase("es-SV");

function TextField({
  id,
  label,
  error,
  register,
  type = "text",
  maxLength,
  placeholder,
  autoComplete,
  format,
  formatOnBlur,
  className,
}: TextFieldProps) {
  const domId = id.replace(/\./g, "_");
  return (
    <FormField id={domId} label={label} error={error}>
      <Input
        id={domId}
        type={type}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={className}
        aria-invalid={Boolean(error)}
        aria-describedby={fieldDescribedBy(domId, { error })}
        {...withFormat(
          register(id as Parameters<UseFormRegister<FormValues>>[0]),
          format,
          formatOnBlur,
        )}
      />
    </FormField>
  );
}

function GuardianFields({
  relationship,
  register,
  errors,
  showWorkPhone,
}: {
  relationship: GuardianRelationship;
  register: UseFormRegister<FormValues>;
  errors: FieldErrors<FormValues>;
  showWorkPhone: boolean;
}) {
  const path = (field: keyof GuardianValues) =>
    `guardians.${relationship}.${field}`;
  const err = (field: keyof GuardianValues): string | undefined =>
    errorMessage(errors, path(field));

  return (
    <fieldset className="space-y-3 rounded-md border border-dashed p-4">
      <legend className="px-1 text-sm font-medium">
        {GUARDIAN_LABELS[relationship]}
      </legend>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <TextField
          id={path("full_name")}
          label="Nombre completo"
          error={err("full_name")}
          register={register}
          maxLength={200}
          autoComplete="off"
        />
        <TextField
          id={path("document_number")}
          label="DUI / documento"
          error={err("document_number")}
          register={register}
          maxLength={30}
          placeholder="012345678"
          autoComplete="off"
          format={maskGuardianDocument}
        />
        <TextField
          id={path("email")}
          label="Correo"
          type="email"
          error={err("email")}
          register={register}
          maxLength={255}
          autoComplete="off"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id={path("mobile_phone")}
          label="Celular"
          type="tel"
          error={err("mobile_phone")}
          register={register}
          maxLength={20}
        />
        <TextField
          id={path("home_phone")}
          label="Teléfono de casa"
          type="tel"
          error={err("home_phone")}
          register={register}
          maxLength={20}
        />
        {showWorkPhone && (
          <TextField
            id={path("work_phone")}
            label="Teléfono de oficina"
            type="tel"
            error={err("work_phone")}
            register={register}
            maxLength={20}
          />
        )}
      </div>
    </fieldset>
  );
}
