export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }

  return digits;
}

export function buildWhatsAppWelcomeUrl(
  phone: string,
  name?: string
): string {
  const number = normalizePhoneForWhatsApp(phone);
  const greeting = name?.trim() ? `Hello ${name.trim()}! ` : "Hello! ";
  const message = `${greeting}Thank you for registering on Advixio360. Welcome aboard - we are glad to have you with us!`;

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
