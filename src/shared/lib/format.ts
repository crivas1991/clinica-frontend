const TIME_ZONE = "America/El_Salvador";

const dateTimeFormat = new Intl.DateTimeFormat("es-SV", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "dd-mm-yyyy HH:mm" in El Salvador time, or "—" when there is no value. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const parts = Object.fromEntries(dateTimeFormat.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.day}-${parts.month}-${parts.year} ${parts.hour}:${parts.minute}`;
}

const moneyFormat = new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** USD with 2 decimals ("$35.50"). The API sends money as a string ("35.50"), never a float. */
export function formatMoney(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? moneyFormat.format(amount) : "—";
}

/** "yyyy-mm-dd" (a date without time, as the API sends it) → "dd-mm-yyyy". */
export function formatDate(value: string | null | undefined): string {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "—";
}

/** Today in El Salvador as "yyyy-mm-dd". */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Full years between a "yyyy-mm-dd" birth date and today (El Salvador), or null if invalid. */
export function ageFromBirthDate(value: string | null | undefined): number | null {
  const birth = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!birth) return null;
  const [year, month, day] = todayIso().split("-").map(Number);
  const [birthYear, birthMonth, birthDay] = [Number(birth[1]), Number(birth[2]), Number(birth[3])];
  const age = year - birthYear - (month < birthMonth || (month === birthMonth && day < birthDay) ? 1 : 0);
  return age >= 0 && age < 150 ? age : null;
}
