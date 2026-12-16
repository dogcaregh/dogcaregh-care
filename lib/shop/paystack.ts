const PAYSTACK_API = "https://api.paystack.co";

function secret(): string {
  if (!process.env.PAYSTACK_SECRET_KEY) throw new Error("PAYSTACK_SECRET_KEY not set");
  return process.env.PAYSTACK_SECRET_KEY;
}

export interface PaystackInitResult {
  authorizationUrl: string;
  reference: string;
}

export async function paystackInit(opts: {
  email: string;
  amountPesewas: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<PaystackInitResult> {
  const res = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: opts.email,
      amount: opts.amountPesewas,
      currency: "GHS",
      reference: opts.reference,
      callback_url: opts.callbackUrl,
      metadata: opts.metadata ?? {},
    }),
  });
  const result = await res.json() as { status: boolean; message?: string; data: { authorization_url: string; reference: string } };
  if (!result.status) throw new Error(result.message ?? "Paystack init failed");
  return {
    authorizationUrl: result.data.authorization_url,
    reference: result.data.reference,
  };
}

export interface PaystackVerifyResult {
  status: string;
  amount: number;
  reference: string;
  paidAt: string;
  customerEmail: string;
  metadata: Record<string, unknown>;
}

export async function paystackVerify(reference: string): Promise<PaystackVerifyResult> {
  const res = await fetch(
    `${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${secret()}` } },
  );
  const result = await res.json() as {
    status: boolean; message?: string;
    data: { status: string; amount: number; reference: string; paid_at: string; customer: { email: string }; metadata: Record<string, unknown> };
  };
  if (!result.status) throw new Error(result.message ?? "Paystack verify failed");
  return {
    status:        result.data.status,
    amount:        result.data.amount,
    reference:     result.data.reference,
    paidAt:        result.data.paid_at,
    customerEmail: result.data.customer?.email ?? "",
    metadata:      result.data.metadata ?? {},
  };
}
