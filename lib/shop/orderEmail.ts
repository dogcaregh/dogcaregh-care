const BRAND = {
  pine:  "#0a2e30",
  teal:  "#00b096",
  cream: "#f8fffe",
  body:  "#4a5957",
  muted: "#8a9694",
  site:  "https://dogcaregh.com",
  logo:  "https://dogcaregh.com/weblogo.png",
  wa:    "0249845451",
};

interface OrderItem {
  name_snapshot: string;
  label_snapshot: string;
  quantity: number;
  unit_price_pesewas: number;
  line_total_pesewas: number;
}

function pesewas(n: number): string {
  return "GHS " + (n / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function renderShopOrderEmail(opts: {
  customerName: string;
  orderRef: string;
  deliveryDay: string;
  address: string;
  neighbourhood: string;
  items: OrderItem[];
  subtotalPesewas: number;
  deliveryFeePesewas: number;
  totalPesewas: number;
  ctaText: string;
  ctaUrl: string;
  isGuest: boolean;
}): string {
  const {
    customerName, orderRef, deliveryDay, address, neighbourhood,
    items, subtotalPesewas, deliveryFeePesewas, totalPesewas,
    ctaText, ctaUrl, isGuest,
  } = opts;

  const itemRows = items.map(i => `
              <tr>
                <td style="padding:10px 0; border-bottom:1px solid #eef2f1; vertical-align:top;">
                  <p style="margin:0 0 2px 0; font-size:14px; font-weight:600; color:${BRAND.pine};">${i.name_snapshot}</p>
                  <p style="margin:0; font-size:13px; color:${BRAND.muted};">${i.label_snapshot ? `${i.label_snapshot} · ` : ""}×${i.quantity} &nbsp;@ ${pesewas(i.unit_price_pesewas)}</p>
                </td>
                <td style="padding:10px 0 10px 16px; border-bottom:1px solid #eef2f1; vertical-align:top; text-align:right; white-space:nowrap;">
                  <span style="font-size:14px; font-weight:600; color:${BRAND.pine};">${pesewas(i.line_total_pesewas)}</span>
                </td>
              </tr>`).join("");

  const guestNote = isGuest ? `
        <tr>
          <td style="padding:0 40px 24px 40px; font-family:'Trebuchet MS',Verdana,sans-serif;">
            <p style="margin:0; font-size:13px; color:${BRAND.muted}; line-height:1.6;">
              💡 <strong style="color:${BRAND.body};">Create a free DogCareGH account</strong> to track all your orders in one place —
              <a href="${BRAND.site}/register" style="color:${BRAND.teal}; font-weight:600;">sign up here</a>.
            </p>
          </td>
        </tr>` : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>DogCareGH Order Confirmed</title>
  <style>
    body { margin:0; padding:0; background-color:${BRAND.cream}; }
    table { border-collapse:collapse; }
    a { text-decoration:none; color:${BRAND.teal}; }
    @media only screen and (max-width:620px) {
      .card  { width:100% !important; border-radius:0 !important; }
      .inner { padding-left:24px !important; padding-right:24px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${BRAND.cream};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;">Order ${orderRef} confirmed — delivering on ${deliveryDay}.&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:28px 16px 40px;">

      <table role="presentation" class="card" width="600" cellpadding="0" cellspacing="0"
        style="width:600px;max-width:600px;background:#fff;border-radius:16px;box-shadow:0 2px 8px rgba(10,46,48,.10);overflow:hidden;">

        <!-- HEADER -->
        <tr>
          <td align="center" style="background-color:${BRAND.pine};padding:24px 32px;">
            <img src="${BRAND.logo}" width="180" alt="DogCareGH" style="display:block;width:180px;max-width:55%;height:auto;border:0;">
          </td>
        </tr>

        <!-- CONFIRM BADGE -->
        <tr>
          <td align="center" style="padding:32px 40px 8px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <div style="display:inline-block;background:rgba(0,176,150,.10);border-radius:50px;padding:8px 20px;margin-bottom:16px;">
              <span style="font-size:14px;font-weight:700;color:${BRAND.teal};">&#10003; Order confirmed</span>
            </div>
            <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:${BRAND.pine};">Thanks, ${customerName}!</h1>
            <p style="margin:0;font-size:15px;line-height:1.6;color:${BRAND.body};">
              Your payment is confirmed and your order is on its way.<br>
              We&rsquo;ll deliver to you on <strong style="color:${BRAND.pine};">${deliveryDay}</strong>.
            </p>
          </td>
        </tr>

        <!-- REF PILL -->
        <tr>
          <td align="center" style="padding:16px 40px 24px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <div style="display:inline-block;border:1px solid #d4e8e5;border-radius:8px;padding:8px 20px;background:#f8fffe;">
              <span style="font-size:12px;color:${BRAND.muted};text-transform:uppercase;letter-spacing:.06em;">Order reference</span><br>
              <span style="font-size:16px;font-weight:700;color:${BRAND.pine};font-family:monospace;">${orderRef}</span>
            </div>
          </td>
        </tr>

        <!-- ITEMS -->
        <tr>
          <td class="inner" style="padding:0 40px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <div style="background:#f8fffe;border:1px solid #d4e8e5;border-radius:12px;padding:20px 22px;">
              <p style="margin:0 0 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:${BRAND.muted};">Items ordered</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${itemRows}
                <!-- subtotal -->
                <tr>
                  <td style="padding:10px 0 4px;font-size:13px;color:${BRAND.muted};">Subtotal</td>
                  <td style="padding:10px 0 4px;text-align:right;font-size:13px;color:${BRAND.muted};">${pesewas(subtotalPesewas)}</td>
                </tr>
                <tr>
                  <td style="padding:0 0 10px;font-size:13px;color:${BRAND.muted};">Delivery</td>
                  <td style="padding:0 0 10px;text-align:right;font-size:13px;color:${BRAND.muted};">${pesewas(deliveryFeePesewas)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0 2px;border-top:1px solid #d4e8e5;font-size:15px;font-weight:700;color:${BRAND.pine};">Total</td>
                  <td style="padding:10px 0 2px;border-top:1px solid #d4e8e5;text-align:right;font-size:15px;font-weight:700;color:${BRAND.pine};">${pesewas(totalPesewas)}</td>
                </tr>
              </table>
            </div>
          </td>
        </tr>

        <!-- DELIVERY INFO -->
        <tr>
          <td class="inner" style="padding:20px 40px 8px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <div style="border:1px solid #eef2f1;border-radius:12px;padding:16px 20px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:${BRAND.muted};">Delivery address</p>
              <p style="margin:0;font-size:14px;color:${BRAND.pine};line-height:1.6;">${address}<br>${neighbourhood}</p>
              <p style="margin:8px 0 0;font-size:13px;color:${BRAND.muted};">Estimated delivery: <strong style="color:${BRAND.body};">${deliveryDay}</strong></p>
            </div>
          </td>
        </tr>

        <!-- CTA -->
        <tr>
          <td align="center" style="padding:28px 40px 20px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              <td align="center" bgcolor="${BRAND.teal}" style="border-radius:10px;">
                <a href="${ctaUrl}" style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:700;color:#fff;text-decoration:none;">${ctaText}</a>
              </td>
            </tr></table>
          </td>
        </tr>

        ${guestNote}

        <!-- FOOTER NOTE -->
        <tr>
          <td class="inner" style="padding:0 40px 32px;font-family:'Trebuchet MS',Verdana,sans-serif;border-top:1px solid #f0f4f3;">
            <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:${BRAND.muted};">
              Questions? Reply to this email or
              <a href="https://wa.me/233${BRAND.wa}" style="color:${BRAND.teal};font-weight:600;">WhatsApp us on ${BRAND.wa}</a>.
              We deliver across Greater Accra every Wednesday &amp; Sunday.
            </p>
          </td>
        </tr>

      </table>

      <!-- OUTER FOOTER -->
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;">
        <tr><td align="center" style="padding:20px 16px;font-family:'Trebuchet MS',Verdana,sans-serif;">
          <p style="margin:0 0 6px;font-size:13px;color:${BRAND.muted};">
            <a href="${BRAND.site}" style="color:${BRAND.teal};font-weight:600;">dogcaregh.com</a>
            &nbsp;&middot;&nbsp; Accra, Ghana
          </p>
          <p style="margin:0;font-size:12px;color:#b3bcba;line-height:1.6;">
            &copy; 2026 DogCareGH Limited. All rights reserved.
          </p>
        </td></tr>
      </table>

    </td></tr>
  </table>
</body>
</html>`;
}

export function renderShopOrderAdminEmail(opts: {
  orderRef: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  neighbourhood: string;
  deliveryDay: string;
  items: OrderItem[];
  totalPesewas: number;
}): string {
  const { orderRef, customerName, phone, email, address, neighbourhood, deliveryDay, items, totalPesewas } = opts;

  const itemLines = items.map(i =>
    `${i.name_snapshot}${i.label_snapshot ? ` (${i.label_snapshot})` : ""} ×${i.quantity} — ${pesewas(i.line_total_pesewas)}`
  ).join("<br>");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>New Shop Order</title></head>
<body style="font-family:'Trebuchet MS',Verdana,sans-serif;background:#f8fffe;margin:0;padding:24px;">
  <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;border:1px solid #d4e8e5;padding:28px 32px;">
    <tr><td>
      <p style="margin:0 0 4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#8a9694;">New shop order</p>
      <h2 style="margin:0 0 20px;font-size:20px;color:#0a2e30;">${orderRef}</h2>

      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#4a5957;">
        <tr><td style="padding:4px 0;color:#8a9694;width:130px;">Customer</td><td style="padding:4px 0;font-weight:600;color:#0a2e30;">${customerName}</td></tr>
        <tr><td style="padding:4px 0;color:#8a9694;">Phone</td><td style="padding:4px 0;">${phone}</td></tr>
        <tr><td style="padding:4px 0;color:#8a9694;">Email</td><td style="padding:4px 0;">${email}</td></tr>
        <tr><td style="padding:4px 0;color:#8a9694;">Address</td><td style="padding:4px 0;">${address}, ${neighbourhood}</td></tr>
        <tr><td style="padding:4px 0;color:#8a9694;">Delivery</td><td style="padding:4px 0;font-weight:600;color:#00b096;">${deliveryDay}</td></tr>
      </table>

      <div style="margin:20px 0;padding:16px 18px;background:#f8fffe;border:1px solid #d4e8e5;border-radius:8px;font-size:14px;color:#0a2e30;line-height:1.8;">
        ${itemLines}
      </div>

      <p style="margin:0;font-size:16px;font-weight:700;color:#0a2e30;">Total: ${pesewas(totalPesewas)}</p>
    </td></tr>
  </table>
</body></html>`;
}

export function renderStatusUpdateEmail(opts: {
  customerName: string;
  orderRef: string;
  orderId: string;
  newStatus: "packed" | "out_for_delivery" | "delivered";
  deliveryDate: string | null;
  totalPesewas: number;
  userId: string | null;
}): string {
  const { customerName, orderRef, orderId, newStatus, deliveryDate, totalPesewas, userId } = opts;
  const firstName = customerName.split(" ")[0];
  const ctaUrl = userId
    ? `${BRAND.site}/shop/orders/${orderId}`
    : `${BRAND.site}/shop/orders`;

  const fmtDate = deliveryDate
    ? new Date(deliveryDate + "T12:00:00").toLocaleDateString("en-GH", { weekday: "long", day: "numeric", month: "long" })
    : null;

  const configs: Record<string, { badge: string; badgeColor: string; badgeBg: string; heading: string; body: string }> = {
    packed: {
      badge:       "Being Packed",
      badgeColor:  "#8b5cf6",
      badgeBg:     "rgba(139,92,246,.10)",
      heading:     "Your order is being packed",
      body:        `Hi ${firstName}, your order <strong style="color:${BRAND.pine};">${orderRef}</strong> is packed and will be out for delivery soon. We&rsquo;ll send you another update when it&rsquo;s on its way.`,
    },
    out_for_delivery: {
      badge:       "On Its Way",
      badgeColor:  "#f59e0b",
      badgeBg:     "rgba(245,158,11,.10)",
      heading:     "Your order is on its way!",
      body:        `Hi ${firstName}, your order <strong style="color:${BRAND.pine};">${orderRef}</strong> is out for delivery.${fmtDate ? ` Expect it today &mdash; <strong style="color:${BRAND.pine};">${fmtDate}</strong>.` : " It should arrive today."}`,
    },
    delivered: {
      badge:       "Delivered",
      badgeColor:  "#10b981",
      badgeBg:     "rgba(16,185,129,.10)",
      heading:     "Your order has been delivered!",
      body:        `Hi ${firstName}, your order <strong style="color:${BRAND.pine};">${orderRef}</strong> has been delivered. We hope your dog loves it! 🐾`,
    },
  };

  const cfg = configs[newStatus];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${cfg.heading} — DogCareGH</title>
  <style>
    body { margin:0;padding:0;background-color:${BRAND.cream}; }
    table { border-collapse:collapse; }
    a { text-decoration:none; }
    @media only screen and (max-width:620px) {
      .card  { width:100% !important; border-radius:0 !important; }
      .inner { padding-left:24px !important; padding-right:24px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${BRAND.cream};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;">${cfg.heading} — ${orderRef}&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:28px 16px 40px;">

      <table role="presentation" class="card" width="600" cellpadding="0" cellspacing="0"
        style="width:600px;max-width:600px;background:#fff;border-radius:16px;box-shadow:0 2px 8px rgba(10,46,48,.10);overflow:hidden;">

        <tr>
          <td align="center" style="background-color:${BRAND.pine};padding:24px 32px;">
            <img src="${BRAND.logo}" width="180" alt="DogCareGH" style="display:block;width:180px;max-width:55%;height:auto;border:0;">
          </td>
        </tr>

        <tr>
          <td align="center" class="inner" style="padding:32px 40px 24px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <div style="display:inline-block;border-radius:50px;padding:7px 18px;margin-bottom:18px;background:${cfg.badgeBg};">
              <span style="font-size:13px;font-weight:700;color:${cfg.badgeColor};">${cfg.badge}</span>
            </div>
            <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:${BRAND.pine};">${cfg.heading}</h1>
            <p style="margin:0;font-size:15px;line-height:1.65;color:${BRAND.body};max-width:460px;">${cfg.body}</p>
          </td>
        </tr>

        <tr>
          <td class="inner" style="padding:0 40px 24px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <div style="border:1px solid #d4e8e5;border-radius:10px;overflow:hidden;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:12px 18px;border-bottom:1px solid #eef2f1;font-size:12px;color:${BRAND.muted};text-transform:uppercase;letter-spacing:.06em;">Order reference</td>
                  <td style="padding:12px 18px;border-bottom:1px solid #eef2f1;font-size:14px;font-weight:700;color:${BRAND.pine};text-align:right;font-family:monospace;">${orderRef}</td>
                </tr>
                <tr>
                  <td style="padding:12px 18px;font-size:12px;color:${BRAND.muted};text-transform:uppercase;letter-spacing:.06em;">Total paid</td>
                  <td style="padding:12px 18px;font-size:14px;font-weight:700;color:${BRAND.pine};text-align:right;">${pesewas(totalPesewas)}</td>
                </tr>
              </table>
            </div>
          </td>
        </tr>

        <tr>
          <td align="center" style="padding:0 40px 32px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              <td align="center" bgcolor="${BRAND.teal}" style="border-radius:10px;">
                <a href="${ctaUrl}" style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:700;color:#fff;text-decoration:none;">Track your order &rarr;</a>
              </td>
            </tr></table>
          </td>
        </tr>

        <tr>
          <td class="inner" style="padding:0 40px 32px;border-top:1px solid #f0f4f3;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:${BRAND.muted};">
              Questions? Reply to this email or
              <a href="https://wa.me/233${BRAND.wa}" style="color:${BRAND.teal};font-weight:600;">WhatsApp us on ${BRAND.wa}</a>.
            </p>
          </td>
        </tr>

      </table>

      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;">
        <tr><td align="center" style="padding:20px 16px;font-family:'Trebuchet MS',Verdana,sans-serif;">
          <p style="margin:0 0 6px;font-size:13px;color:${BRAND.muted};">
            <a href="${BRAND.site}" style="color:${BRAND.teal};font-weight:600;">dogcaregh.com</a>
            &nbsp;&middot;&nbsp; Accra, Ghana
          </p>
          <p style="margin:0;font-size:12px;color:#b3bcba;">&copy; 2026 DogCareGH Limited.</p>
        </td></tr>
      </table>

    </td></tr>
  </table>
</body>
</html>`;
}

export function renderShopReminderEmail(opts: {
  customerName: string;
  orderRef: string;
  items: OrderItem[];
  totalPesewas: number;
  shopUrl: string;
}): string {
  const { customerName, orderRef, items, totalPesewas, shopUrl } = opts;
  const firstName = customerName.split(" ")[0];

  const itemRows = items.map(i => `
              <tr>
                <td style="padding:9px 0;border-bottom:1px solid #eef2f1;vertical-align:top;">
                  <p style="margin:0 0 2px;font-size:14px;font-weight:600;color:${BRAND.pine};">${i.name_snapshot}</p>
                  ${i.label_snapshot ? `<p style="margin:0;font-size:12px;color:${BRAND.muted};">${i.label_snapshot} &nbsp;·&nbsp; ×${i.quantity}</p>` : `<p style="margin:0;font-size:12px;color:${BRAND.muted};">×${i.quantity}</p>`}
                </td>
                <td style="padding:9px 0 9px 16px;border-bottom:1px solid #eef2f1;vertical-align:top;text-align:right;white-space:nowrap;">
                  <span style="font-size:14px;font-weight:600;color:${BRAND.pine};">${pesewas(i.line_total_pesewas)}</span>
                </td>
              </tr>`).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>Time to reorder — DogCareGH</title>
  <style>
    body { margin:0;padding:0;background-color:${BRAND.cream}; }
    table { border-collapse:collapse; }
    a { text-decoration:none; }
    @media only screen and (max-width:620px) {
      .card  { width:100% !important; border-radius:0 !important; }
      .inner { padding-left:24px !important; padding-right:24px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${BRAND.cream};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;">Hey ${firstName}, your dog's food is probably running low — time to restock!&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:28px 16px 40px;">

      <table role="presentation" class="card" width="600" cellpadding="0" cellspacing="0"
        style="width:600px;max-width:600px;background:#fff;border-radius:16px;box-shadow:0 2px 8px rgba(10,46,48,.10);overflow:hidden;">

        <!-- HEADER -->
        <tr>
          <td align="center" style="background-color:${BRAND.pine};padding:24px 32px;">
            <img src="${BRAND.logo}" width="180" alt="DogCareGH" style="display:block;width:180px;max-width:55%;height:auto;border:0;">
          </td>
        </tr>

        <!-- INTRO -->
        <tr>
          <td class="inner" align="center" style="padding:32px 40px 20px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <div style="font-size:40px;margin-bottom:12px;">🐾</div>
            <h1 style="margin:0 0 10px;font-size:22px;font-weight:700;color:${BRAND.pine};">Time to restock, ${firstName}!</h1>
            <p style="margin:0;font-size:15px;line-height:1.6;color:${BRAND.body};max-width:460px;">
              It&rsquo;s been about a month since your last order. Your dog&rsquo;s food supply is probably running low &mdash;
              reorder now so they don&rsquo;t miss a meal.
            </p>
          </td>
        </tr>

        <!-- LAST ORDER -->
        <tr>
          <td class="inner" style="padding:0 40px 8px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <p style="margin:0 0 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:${BRAND.muted};">
              Your last order &nbsp;&middot;&nbsp; <span style="font-family:monospace;font-weight:700;color:${BRAND.pine};">${orderRef}</span>
            </p>
            <div style="background:#f8fffe;border:1px solid #d4e8e5;border-radius:12px;padding:16px 20px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${itemRows}
                <tr>
                  <td style="padding:10px 0 2px;border-top:1px solid #d4e8e5;font-size:14px;font-weight:700;color:${BRAND.pine};">Total</td>
                  <td style="padding:10px 0 2px;border-top:1px solid #d4e8e5;text-align:right;font-size:14px;font-weight:700;color:${BRAND.pine};">${pesewas(totalPesewas)}</td>
                </tr>
              </table>
            </div>
          </td>
        </tr>

        <!-- CTA -->
        <tr>
          <td align="center" style="padding:28px 40px 20px;font-family:'Trebuchet MS',Verdana,sans-serif;">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              <td align="center" bgcolor="${BRAND.teal}" style="border-radius:10px;">
                <a href="${shopUrl}" style="display:inline-block;padding:14px 40px;font-size:15px;font-weight:700;color:#fff;text-decoration:none;">Reorder now &rarr;</a>
              </td>
            </tr></table>
            <p style="margin:12px 0 0;font-size:13px;color:${BRAND.muted};">
              We deliver across Accra every Wednesday &amp; Sunday.
            </p>
          </td>
        </tr>

        <!-- FOOTER NOTE -->
        <tr>
          <td class="inner" style="padding:0 40px 32px;font-family:'Trebuchet MS',Verdana,sans-serif;border-top:1px solid #f0f4f3;">
            <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:${BRAND.muted};">
              You opted in to restock reminders when you placed order ${orderRef}.
              To stop receiving these, reply to this email with &ldquo;unsubscribe&rdquo; or
              <a href="https://wa.me/233${BRAND.wa}" style="color:${BRAND.teal};">message us on WhatsApp</a>.
            </p>
          </td>
        </tr>

      </table>

      <!-- OUTER FOOTER -->
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;">
        <tr><td align="center" style="padding:20px 16px;font-family:'Trebuchet MS',Verdana,sans-serif;">
          <p style="margin:0 0 6px;font-size:13px;color:${BRAND.muted};">
            <a href="${BRAND.site}" style="color:${BRAND.teal};font-weight:600;">dogcaregh.com</a>
            &nbsp;&middot;&nbsp; Accra, Ghana
          </p>
          <p style="margin:0;font-size:12px;color:#b3bcba;line-height:1.6;">
            &copy; 2026 DogCareGH Limited. All rights reserved.
          </p>
        </td></tr>
      </table>

    </td></tr>
  </table>
</body>
</html>`;
}
