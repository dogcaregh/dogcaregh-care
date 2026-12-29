import twilio from "twilio";

// ── Phone normalisation ──────────────────────────────────────────────────────
// Accepts: 0244000000 · 233244000000 · +233244000000
// Returns: +233XXXXXXXXX
function toE164Ghana(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("233")) return `+${digits}`;
  if (digits.startsWith("0"))   return `+233${digits.slice(1)}`;
  return `+${digits}`;
}

// ── Reorder reminder ─────────────────────────────────────────────────────────
//
// Twilio WhatsApp note:
//   • Sandbox (testing): free-form messages work without template approval.
//     Set TWILIO_WHATSAPP_FROM=whatsapp:+14155238886 and join the sandbox first.
//   • Production: business-initiated messages (sent > 24 h after last customer
//     message) require a pre-approved WhatsApp template (HSM). Submit the
//     template below to Twilio's console → Messaging → Content Template Builder.
//
// Suggested template to submit:
//   Name:     dogcaregh_reorder_reminder
//   Category: UTILITY
//   Body:     "Hi {{1}}! 🐾 It's been about a month since your last DogCareGH
//              order ({{2}}). Your dog's food is probably running low — reorder
//              before they miss a meal: {{3}}"
//
// Once approved, switch to the contentSid form shown in the comment below.

export async function sendWhatsAppReminder(opts: {
  to:           string;
  customerName: string;
  orderRef:     string;
  shopUrl:      string;
}): Promise<void> {
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from  = process.env.TWILIO_WHATSAPP_FROM ?? "whatsapp:+14155238886";

  if (!sid || !token) throw new Error("Twilio credentials not configured");

  const client    = twilio(sid, token);
  const toNumber  = `whatsapp:${toE164Ghana(opts.to)}`;
  const firstName = opts.customerName.split(" ")[0];

  /* ── Sandbox / free-form (use while testing) ── */
  const body = [
    `Hi ${firstName}! 🐾`,
    `It's been about a month since your last DogCareGH order (${opts.orderRef}).`,
    `Your dog's food is probably running low — reorder before they miss a meal!`,
    ``,
    `👉 ${opts.shopUrl}`,
  ].join("\n");

  await client.messages.create({ from, to: toNumber, body });

  /* ── Template / HSM (switch to this once your template is approved) ──
  const templateSid = process.env.TWILIO_REMINDER_TEMPLATE_SID;
  if (!templateSid) throw new Error("TWILIO_REMINDER_TEMPLATE_SID not set");
  await client.messages.create({
    from,
    to:         toNumber,
    contentSid: templateSid,
    contentVariables: JSON.stringify({
      "1": firstName,
      "2": opts.orderRef,
      "3": opts.shopUrl,
    }),
  });
  ── */
}
