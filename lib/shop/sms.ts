// Accepts: 0244000000 · 233244000000 · +233244000000
function toArkeselFormat(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0"))   return `233${digits.slice(1)}`;
  return digits;
}

export async function sendSmsReminder(opts: {
  to:           string;
  customerName: string;
  orderRef:     string;
  shopUrl:      string;
}): Promise<void> {
  const apiKey   = process.env.ARKESEL_API_KEY;
  const senderId = process.env.ARKESEL_SENDER_ID;

  if (!apiKey || !senderId) throw new Error("Arkesel credentials not configured");

  const firstName = opts.customerName.split(" ")[0];
  const message =
    `Hi ${firstName}! Your DogCareGH order ${opts.orderRef} was ~1 month ago ` +
    `— time to restock your dog's food. Reorder: ${opts.shopUrl} ` +
    `Reply STOP to unsubscribe.`;

  const res = await fetch("https://sms.arkesel.com/api/v2/sms/send", {
    method:  "POST",
    headers: { "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender:     senderId,
      message,
      recipients: [toArkeselFormat(opts.to)],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Arkesel error ${res.status}: ${text}`);
  }
}
