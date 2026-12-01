let transporterPromise = null;

const smtpConfigured = () => Boolean(process.env.SMTP_HOST);
const resendKey = () => process.env.RESEND_API_KEY;

const getTransporter = async () => {
  if (!transporterPromise) {
    transporterPromise = import("nodemailer").then(({ default: nodemailer }) => {
      const port = Number(process.env.SMTP_PORT) || 587;

      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE === "true" || port === 465,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
      });
    });
  }

  return transporterPromise;
};

export const emailConfigured = () =>
  Boolean(process.env.STUDIO_EMAIL && (smtpConfigured() || resendKey()));

export async function sendStudioEmail({ subject, text, to }) {
  const recipient = to || process.env.STUDIO_EMAIL || process.env.MAIL_TO;
  if (!recipient) return false;

  const from =
    process.env.MAIL_FROM ||
    process.env.SMTP_USER ||
    "no-reply@beebaboys.local";
  const body = String(text || "").slice(0, 10000);

  try {
    if (smtpConfigured()) {
      const transporter = await getTransporter();
      await transporter.sendMail({ from, to: recipient, subject, text: body });
      return true;
    }

    if (resendKey()) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from, to: recipient, subject, text: body }),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(`Resend responded ${response.status} ${detail}`);
      }

      return true;
    }
  } catch (error) {
    console.error("Email notification failed:", error.message);
  }

  return false;
}
