import nodemailer from 'nodemailer'

/**
 * Check if email sending is configured via Resend API or SMTP env variables.
 * Never logs or exposes secrets.
 */
export function getEmailServiceStatus() {
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim()) {
    return { ready: true, provider: 'resend' }
  }
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    return { ready: true, provider: 'smtp' }
  }
  return { ready: false, provider: null }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatINR(num) {
  const val = Number(num) || 0
  return val.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

export function buildReceiptHtml({
  restaurantName,
  restaurantAddress = '',
  restaurantPhone = '',
  tableNumber,
  customerName = '',
  orders = [],
  subtotal = 0,
  tax = 0,
  serviceCharge = 0,
  discountAmount = 0,
  couponCode = '',
  tipAmount = 0,
  total = 0,
  paymentMethod = '',
  issuedAt = new Date(),
}) {
  const dateStr = new Date(issuedAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })

  const itemRows = []
  for (const o of orders) {
    for (const it of o.items || []) {
      const base = Number(it.price) || 0
      const sizePrice = Number(it.selectedSize?.price) || 0
      const extrasTotal = (it.extras || []).reduce((s, ex) => s + (Number(ex.price) || 0), 0)
      const dealsTotal = (it.selectedDeals || []).reduce((s, d) => s + (Number(d.price) || 0), 0)
      const lineTotal = (base + sizePrice + extrasTotal + dealsTotal) * (Number(it.quantity) || 1)

      const metaParts = []
      if (it.selectedSize?.name) metaParts.push(it.selectedSize.name)
      if (it.spiceLevel) metaParts.push(`Spice: ${it.spiceLevel}`)
      if (it.extras?.length) metaParts.push(`+ ${it.extras.map((e) => e.name).join(', ')}`)
      if (it.selectedDeals?.length) metaParts.push(`Combo: ${it.selectedDeals.map((d) => d.name).join(', ')}`)

      itemRows.push(`
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ececef;vertical-align:top;">
            <div style="font-size:13px;font-weight:700;color:#111827;">${escapeHtml(it.quantity)}× ${escapeHtml(it.name)}</div>
            ${metaParts.length ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;">${escapeHtml(metaParts.join(' · '))}</div>` : ''}
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #ececef;text-align:right;font-size:13px;font-weight:600;color:#111827;white-space:nowrap;">
            ₹${formatINR(lineTotal)}
          </td>
        </tr>
      `)
    }
  }

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px 12px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4e4e7;">
    <div style="background:#0a0a0a;padding:24px;text-align:center;color:#ffffff;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fbbf24;">Digital Receipt</div>
      <h1 style="margin:6px 0 4px 0;font-size:22px;font-weight:800;">${escapeHtml(restaurantName)}</h1>
      ${restaurantAddress ? `<p style="margin:0;font-size:12px;color:#a1a1aa;">${escapeHtml(restaurantAddress)}</p>` : ''}
      ${restaurantPhone ? `<p style="margin:4px 0 0 0;font-size:12px;color:#a1a1aa;">Ph: ${escapeHtml(restaurantPhone)}</p>` : ''}
    </div>
    <div style="padding:20px 24px;">
      <div style="display:flex;justify-content:space-between;font-size:12px;color:#52525b;padding-bottom:14px;border-bottom:1px dashed #d4d4d8;">
        <div>
          <div><strong>Table:</strong> ${escapeHtml(tableNumber)}</div>
          ${customerName ? `<div><strong>Guest:</strong> ${escapeHtml(customerName)}</div>` : ''}
        </div>
        <div style="text-align:right;">
          <div>${escapeHtml(dateStr)}</div>
          ${paymentMethod ? `<div><strong>Paid via:</strong> ${escapeHtml(paymentMethod.replace('_', ' ').toUpperCase())}</div>` : ''}
        </div>
      </div>

      <table style="width:100%;border-collapse:collapse;margin-top:8px;">
        <tbody>
          ${itemRows.join('') || `<tr><td colspan="2" style="padding:12px 0;font-size:13px;color:#71717a;">Order items summary</td></tr>`}
        </tbody>
      </table>

      <table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:13px;">
        <tr>
          <td style="padding:4px 0;color:#52525b;">Subtotal</td>
          <td style="padding:4px 0;text-align:right;font-weight:600;color:#111827;">₹${formatINR(subtotal)}</td>
        </tr>
        ${tax > 0 ? `<tr><td style="padding:4px 0;color:#52525b;">GST / Taxes</td><td style="padding:4px 0;text-align:right;font-weight:600;color:#111827;">₹${formatINR(tax)}</td></tr>` : ''}
        ${serviceCharge > 0 ? `<tr><td style="padding:4px 0;color:#52525b;">Service Charge</td><td style="padding:4px 0;text-align:right;font-weight:600;color:#111827;">₹${formatINR(serviceCharge)}</td></tr>` : ''}
        ${discountAmount > 0 ? `<tr><td style="padding:4px 0;color:#059669;">Discount ${couponCode ? `(${escapeHtml(couponCode)})` : ''}</td><td style="padding:4px 0;text-align:right;font-weight:600;color:#059669;">-₹${formatINR(discountAmount)}</td></tr>` : ''}
        ${tipAmount > 0 ? `<tr><td style="padding:4px 0;color:#52525b;">Tip</td><td style="padding:4px 0;text-align:right;font-weight:600;color:#111827;">₹${formatINR(tipAmount)}</td></tr>` : ''}
        <tr>
          <td style="padding:12px 0 0 0;border-top:2px solid #111827;font-size:16px;font-weight:800;color:#111827;">Grand Total</td>
          <td style="padding:12px 0 0 0;border-top:2px solid #111827;text-align:right;font-size:18px;font-weight:900;color:#d97706;">₹${formatINR(total)}</td>
        </tr>
      </table>

      <div style="margin-top:22px;padding:12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;text-align:center;font-size:12px;color:#92400e;">
        Thank you for dining with us! We hope to see you again soon.
      </div>
    </div>
    <div style="background:#fafafa;padding:12px;text-align:center;font-size:11px;color:#71717a;border-top:1px solid #e4e4e7;">
      Powered by <strong>TableTap</strong> · Digital Cafe Ordering
    </div>
  </div>
</body>
</html>`
}

export async function sendEmail({ to, subject, html }) {
  const status = getEmailServiceStatus()
  if (!status.ready) {
    return {
      sent: false,
      configured: false,
      reason: 'Email service is not configured yet (set RESEND_API_KEY or SMTP_* env vars).',
    }
  }

  const from =
    process.env.SMTP_FROM ||
    process.env.RESEND_FROM ||
    (process.env.SMTP_USER ? `TableTap Receipts <${process.env.SMTP_USER}>` : 'TableTap <onboarding@resend.dev>')

  if (status.provider === 'resend') {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    })
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '')
      throw new Error(`Email send failed (${resp.status}): ${errText.slice(0, 160)}`)
    }
    return { sent: true, configured: true, provider: 'resend' }
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  await transporter.sendMail({
    from,
    to,
    subject,
    html,
  })
  return { sent: true, configured: true, provider: 'smtp' }
}
