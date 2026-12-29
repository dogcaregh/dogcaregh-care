import { Resend } from "resend";
import { serviceDb } from "@/lib/require-admin";
import { renderStatusUpdateEmail } from "@/lib/shop/orderEmail";
import { sendOrderStatusSms } from "@/lib/shop/sms";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

const STATUS_SUBJECTS: Record<string, string> = {
  packed:           "Your DogCareGH order is being packed",
  out_for_delivery: "Your DogCareGH order is on its way!",
  delivered:        "Your DogCareGH order has been delivered",
};

export interface NotifiableOrder {
  id:                string;
  order_ref:         string;
  customer_name:     string;
  email:             string;
  phone:             string;
  user_id:           string | null;
  reminder_channel:  string;
  total_pesewas:     number;
  delivery_batch_id: string | null;
}

export async function sendStatusNotification(
  order: NotifiableOrder,
  newStatus: string,
): Promise<void> {
  if (!STATUS_SUBJECTS[newStatus]) return;

  const db = serviceDb();

  let deliveryDate: string | null = null;
  if (order.delivery_batch_id) {
    const { data: batch } = await db
      .from("shop_delivery_batches")
      .select("delivery_date")
      .eq("id", order.delivery_batch_id)
      .single();
    deliveryDate = batch?.delivery_date ?? null;
  }

  const html = renderStatusUpdateEmail({
    customerName: order.customer_name,
    orderRef:     order.order_ref,
    orderId:      order.id,
    newStatus:    newStatus as "packed" | "out_for_delivery" | "delivered",
    deliveryDate,
    totalPesewas: order.total_pesewas,
    userId:       order.user_id,
  });

  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from:    "DogCareGH <noreply@dogcaregh.com>",
    to:      order.email,
    subject: `${STATUS_SUBJECTS[newStatus]} · ${order.order_ref}`,
    html,
  });

  if (newStatus === "out_for_delivery" && order.phone && order.reminder_channel === "sms") {
    const trackUrl = order.user_id
      ? `${SITE_URL}/shop/orders/${order.id}`
      : `${SITE_URL}/shop/orders`;
    await sendOrderStatusSms({
      to:           order.phone,
      customerName: order.customer_name,
      orderRef:     order.order_ref,
      deliveryDate,
      trackUrl,
    });
  }
}
