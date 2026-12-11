// Shared display helpers.

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

// Mask a phone number for lists: "+92 300 4189201" -> "0300•••4189"-style.
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return phone;
  const last4 = digits.slice(-4);
  // Prefer local 03XXXXXXXXX format
  const local = digits.startsWith("92")
    ? `0${digits.slice(2)}`
    : digits.startsWith("3")
    ? `0${digits}`
    : digits;
  if (local.length >= 11) {
    return `${local.slice(0, 4)}•••${local.slice(-4)}`;
  }
  return `${digits.slice(0, 4)}•••${last4}`;
}

export function isFutureDateTime(value: string): boolean {
  const t = new Date(value).getTime();
  return !Number.isNaN(t) && t > Date.now();
}

export function isPastDue(dueLabel: string): boolean {
  // dueLabel like "14 Dec 2026" — compare loosely; used for late badges.
  const t = new Date(dueLabel).getTime();
  return !Number.isNaN(t) && t < Date.now();
}
