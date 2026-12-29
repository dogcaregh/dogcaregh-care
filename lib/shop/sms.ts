import twilio from "twilio";

// Accepts: 0244000000 · 233244000000 · +233244000000
function toE164Ghana(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("233")) return `+${digits}`;
  if (digits.startsWith("0"))   return `+233${digits.slice(1)}`;
  return `+${digits}`;
}

export async function sendSmsReminder(opts: {
  to:           string;
  customerName: string;
  orderRef:     string;
  shopUrl:      string;
}): Promise<void> {
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from  = process.env.TWILIO_SMS_FROM;

  if (!sid || !token || !from) throw new Error("Twilio SMS credentials not configured");

  const firstName = opts.customerName.split(" ")[0];

  // Keep under 160 chars so it sends as a single SMS segment
  const body =
    `Hi ${firstName}! Your DogCareGH order ${opts.orderRef} was ~1 month ago ` +
    `— time to restock your dog's food. Reorder: ${opts.shopUrl} ` +
    `Reply STOP to unsubscribe.`;

  const client = twilio(sid, token);
  await client.messages.create({ from, to: toE164Ghana(opts.to), body });
}
