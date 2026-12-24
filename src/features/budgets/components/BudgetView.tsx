"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ActionResult } from "@/shared/api/action-result";
import { formatDateTime, formatMoney } from "@/shared/lib/format";

import {
  addPaymentAction,
  closeBudgetAction,
  removeBudgetItemAction,
  saveBudgetItemAction,
  voidPaymentAction,
} from "../actions";
import {
  PRICE_PATTERN,
  STATUS_LABELS,
  type Budget,
  type BudgetItem,
  type ServiceOption,
} from "../types";

type Draft = {
  itemId: number | null;
  serviceId: string;
  quantity: string;
  description: string;
  price: string;
  performed: boolean;
};

const EMPTY: Draft = {
  itemId: null,
  serviceId: "",
  quantity: "1",
  description: "",
  price: "",
  performed: false,
};

const toCents = (value: string) => Math.round(Number(value) * 100);

export function BudgetView({
  budget,
  services,
}: {
  budget: Budget;
  services: ServiceOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [serviceFilter, setServiceFilter] = useState("");
  const [amount, setAmount] = useState("");

  // The line's service may be inactive now: keep it selectable while editing that line.
  const serviceOptions = useMemo(() => {
    const term = serviceFilter.trim().toLowerCase();
    const list = term
      ? services.filter((service) =>
          `${service.code ?? ""} ${service.name}`.toLowerCase().includes(term),
        )
      : services;
    const current = budget.items.find(
      (item) => item.id === draft.itemId,
    )?.service;
    return current && !list.some((service) => service.id === current.id)
      ? [
          { id: current.id, code: null, name: current.name ?? "Servicio" },
          ...list,
        ]
      : list;
  }, [services, serviceFilter, budget.items, draft.itemId]);

  const draftSubtotal =
    PRICE_PATTERN.test(draft.price) && /^\d+$/.test(draft.quantity)
      ? (toCents(draft.price) * Number(draft.quantity)) / 100
      : null;

  const run = (
    action: () => Promise<ActionResult>,
    success: string,
    after?: () => void,
  ) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        const detail = result.fieldErrors
          ? Object.values(result.fieldErrors).flat()[0]
          : undefined;
        toast.error(detail ?? result.message ?? "No se pudo guardar.");
        return;
      }
      toast.success(success);
      after?.();
      router.refresh();
    });

  const saveDraft = () => {
    if (!draft.serviceId) return toast.error("Elija el servicio.");
    if (
      !/^\d+$/.test(draft.quantity) ||
      Number(draft.quantity) < 1 ||
      Number(draft.quantity) > 999
    )
      return toast.error("La cantidad debe ser un número de 1 a 999.");
    if (!PRICE_PATTERN.test(draft.price))
      return toast.error("Escriba el precio (máximo 2 decimales).");
    run(
      () =>
        saveBudgetItemAction(budget.patient_id, budget.id, draft.itemId, {
          service_id: Number(draft.serviceId),
          quantity: Number(draft.quantity),
          description: draft.description.trim() || null,
          unit_price: draft.price,
          performed: draft.performed,
        }),
      draft.itemId ? "Línea actualizada." : "Línea agregada.",
      () => setDraft(EMPTY),
    );
  };

  const edit = (item: BudgetItem) =>
    setDraft({
      itemId: item.id,
      serviceId: String(item.service.id),
      quantity: String(item.quantity),
      description: item.description ?? "",
      price: item.unit_price,
      performed: item.performed,
    });

  const togglePerformed = (item: BudgetItem, performed: boolean) =>
    run(
      () =>
        saveBudgetItemAction(budget.patient_id, budget.id, item.id, {
          service_id: item.service.id,
          quantity: item.quantity,
          description: item.description,
          unit_price: item.unit_price,
          performed,
        }),
      performed ? "Marcado como realizado." : "Marcado como pendiente.",
    );

  const validPayments = budget.payments.filter((payment) => !payment.voided_at);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Presupuesto de {budget.doctor.full_name}{" "}
            <Badge variant={budget.status === "open" ? "default" : "secondary"}>
              {STATUS_LABELS[budget.status]}
            </Badge>
          </h2>
          <p className="text-xs text-muted-foreground">
            Abierto {formatDateTime(budget.created_at)}
            {budget.created_by && ` · ${budget.created_by}`}
            {budget.closed_at &&
              ` · Cerrado ${formatDateTime(budget.closed_at)}${budget.closed_by ? ` · ${budget.closed_by}` : ""}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
          >
            Imprimir
          </Button>
          {budget.can_edit && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="outline" disabled={pending}>
                  Cerrar presupuesto
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Cerrar este presupuesto?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Quedará en el historial en solo lectura: ya no se podrán
                    cambiar líneas ni registrar o anular abonos. Después se
                    puede abrir un presupuesto nuevo.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      run(
                        () => closeBudgetAction(budget.patient_id, budget.id),
                        "Presupuesto cerrado.",
                      )
                    }
                  >
                    Cerrar presupuesto
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* ---- Add / edit a line ---- */}
      {budget.can_edit && (
        <section
          aria-label={draft.itemId ? "Editar línea" : "Agregar línea"}
          className="space-y-3 rounded-lg border bg-white p-4 print:hidden"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            {draft.itemId ? "Editar línea" : "Agregar servicio"}
          </h3>
          <div className="grid gap-3 md:grid-cols-[6rem_minmax(14rem,2fr)_minmax(10rem,2fr)_8rem_8rem_auto] md:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="item-quantity">Cantidad</Label>
              <Input
                id="item-quantity"
                inputMode="numeric"
                value={draft.quantity}
                maxLength={3}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    quantity: event.target.value.replace(/\D/g, ""),
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="item-service">Servicio</Label>
              <Input
                aria-label="Buscar servicio"
                placeholder="Buscar servicio…"
                value={serviceFilter}
                onChange={(event) => setServiceFilter(event.target.value)}
                className="mb-1.5"
              />
              <Select
                value={draft.serviceId}
                onValueChange={(serviceId) => setDraft({ ...draft, serviceId })}
              >
                <SelectTrigger id="item-service" className="w-full">
                  <SelectValue placeholder="Seleccione servicio" />
                </SelectTrigger>
                <SelectContent>
                  {serviceOptions.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      Sin resultados
                    </div>
                  ) : (
                    serviceOptions.map((service) => (
                      <SelectItem key={service.id} value={String(service.id)}>
                        {service.code ? `${service.code} · ` : ""}
                        {service.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="item-description">Descripción</Label>
              <Input
                id="item-description"
                value={draft.description}
                maxLength={500}
                placeholder="Ej.: pieza 3-6"
                onChange={(event) =>
                  setDraft({ ...draft, description: event.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="item-price">Precio $</Label>
              <Input
                id="item-price"
                inputMode="decimal"
                value={draft.price}
                maxLength={8}
                placeholder="0.00"
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    price: event.target.value.replace(/[^\d.]/g, ""),
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Subtotal $</p>
              <p className="flex h-9 items-center rounded-md border bg-slate-50 px-3 text-sm tabular-nums">
                {draftSubtotal === null ? "—" : formatMoney(draftSubtotal)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button type="button" onClick={saveDraft} disabled={pending}>
                {draft.itemId ? "Guardar" : "Agregar"}
              </Button>
              {draft.itemId && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDraft(EMPTY)}
                >
                  Cancelar
                </Button>
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            El precio se escribe a mano; el catálogo solo da la lista de
            servicios.
          </p>
        </section>
      )}

      {/* ---- Lines ---- */}
      <section className="rounded-lg border bg-white p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead>Servicio</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead className="text-right">Precio $</TableHead>
              <TableHead className="text-right">Subtotal $</TableHead>
              <TableHead>Realizado</TableHead>
              {budget.can_edit && (
                <TableHead className="print:hidden">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {budget.items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-8 text-center text-muted-foreground"
                >
                  Sin servicios.
                </TableCell>
              </TableRow>
            ) : (
              budget.items.map((item) => (
                <TableRow
                  key={item.id}
                  className={
                    draft.itemId === item.id ? "bg-brand-50" : undefined
                  }
                >
                  <TableCell className="text-right tabular-nums">
                    {item.quantity}
                  </TableCell>
                  <TableCell>{item.service.name ?? "—"}</TableCell>
                  <TableCell className="max-w-xs whitespace-normal break-words text-slate-600">
                    {item.description ?? ""}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(item.unit_price)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(item.subtotal)}
                  </TableCell>
                  <TableCell>
                    <Checkbox
                      aria-label={`Realizado: ${item.service.name ?? "servicio"}`}
                      checked={item.performed}
                      disabled={!budget.can_edit || pending}
                      onCheckedChange={(checked) =>
                        togglePerformed(item, checked === true)
                      }
                    />
                  </TableCell>
                  {budget.can_edit && (
                    <TableCell className="text-right print:hidden">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => edit(item)}
                        >
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() =>
                            run(
                              () =>
                                removeBudgetItemAction(
                                  budget.patient_id,
                                  budget.id,
                                  item.id,
                                ),
                              "Línea quitada.",
                            )
                          }
                        >
                          Quitar
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      {/* ---- Totals and abonos ---- */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="Abonos"
          className="space-y-3 rounded-lg border bg-white p-4 print:hidden"
        >
          <h3 className="text-sm font-semibold text-slate-900">Abonos ($)</h3>
          {budget.can_add_payment ? (
            <div className="flex gap-2">
              <Input
                aria-label="Monto del abono"
                inputMode="decimal"
                placeholder="0.00"
                maxLength={8}
                value={amount}
                onChange={(event) =>
                  setAmount(event.target.value.replace(/[^\d.]/g, ""))
                }
              />
              <Button
                type="button"
                disabled={pending || !amount}
                onClick={() =>
                  run(
                    () =>
                      addPaymentAction(budget.patient_id, budget.id, amount),
                    "Abono registrado.",
                    () => setAmount(""),
                  )
                }
              >
                Agregar
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {budget.status === "open"
                ? "Los abonos los registra el médico del presupuesto."
                : "Presupuesto cerrado."}
            </p>
          )}
        </section>

        <section
          aria-label="Totales"
          className="rounded-lg border bg-white p-4"
        >
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(budget.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Abonado</dt>
              <dd className="tabular-nums">{formatMoney(budget.paid)}</dd>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <dt>Saldo</dt>
              <dd className="tabular-nums">{formatMoney(budget.balance)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="space-y-3 rounded-lg border bg-white p-4">
        <h3 className="text-base font-semibold text-slate-900">
          Detalle de abonos
        </h3>
        {budget.payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin abonos.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Registrado por</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead>
                  <span className="sr-only">Estado</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {budget.payments.map((payment) => (
                <TableRow
                  key={payment.id}
                  className={
                    payment.voided_at ? "text-muted-foreground" : undefined
                  }
                >
                  <TableCell className="tabular-nums">
                    {formatDateTime(payment.created_at)}
                  </TableCell>
                  <TableCell>{payment.created_by ?? "—"}</TableCell>
                  <TableCell
                    className={`text-right tabular-nums ${payment.voided_at ? "line-through" : ""}`}
                  >
                    {formatMoney(payment.amount)}
                  </TableCell>
                  <TableCell className="text-right">
                    {payment.voided_at ? (
                      <span className="text-xs">
                        Anulado {formatDateTime(payment.voided_at)} ·{" "}
                        {payment.voided_by}: {payment.void_reason}
                      </span>
                    ) : (
                      budget.can_void_payment && (
                        <VoidPaymentButton
                          budget={budget}
                          paymentId={payment.id}
                          disabled={pending}
                          run={run}
                        />
                      )
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2}>Total abonado</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatMoney(
                    validPayments.reduce(
                      (sum, payment) => sum + toCents(payment.amount),
                      0,
                    ) / 100,
                  )}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        )}
      </section>
    </div>
  );
}

function VoidPaymentButton({
  budget,
  paymentId,
  disabled,
  run,
}: {
  budget: Budget;
  paymentId: number;
  disabled: boolean;
  run: (
    action: () => Promise<ActionResult>,
    success: string,
    after?: () => void,
  ) => void;
}) {
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          className="print:hidden"
        >
          Anular
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Anular abono</AlertDialogTitle>
          <AlertDialogDescription>
            El abono no se borra: queda anulado, con el motivo, en el detalle y
            en la bitácora.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor={`void-reason-${paymentId}`}>Motivo</Label>
          <Input
            id={`void-reason-${paymentId}`}
            value={reason}
            maxLength={255}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button
            type="button"
            disabled={reason.trim().length < 5}
            onClick={() => {
              setOpen(false);
              run(
                () =>
                  voidPaymentAction(
                    budget.patient_id,
                    budget.id,
                    paymentId,
                    reason,
                  ),
                "Abono anulado.",
                () => setReason(""),
              );
            }}
          >
            Anular abono
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
