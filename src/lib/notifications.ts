import nodemailer from "nodemailer";
import prisma from "@/lib/prisma";
import { logger } from "@/lib/logger";

export interface FallbackSendResult {
  ok: boolean;
  channel?: "SMS" | "EMAIL";
  error?: string;
}

export function isSmsConfigured(): boolean {
  return Boolean(
    (process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER) ||
      process.env.SMS_WEBHOOK_URL
  );
}

export function isEmailConfigured(): boolean {
  return Boolean(
    (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) ||
      process.env.RESEND_API_KEY
  );
}

export async function sendSmsFallback(phone: string, text: string): Promise<FallbackSendResult> {
  // 1. Generic PK / custom SMS webhook (e.g., VeevoTech / BrandedSMS / custom relay)
  if (process.env.SMS_WEBHOOK_URL) {
    try {
      const res = await fetch(process.env.SMS_WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.SMS_API_KEY ? { Authorization: `Bearer ${process.env.SMS_API_KEY}` } : {}),
        },
        body: JSON.stringify({ to: phone, message: text }),
      });
      if (!res.ok) {
        return { ok: false, channel: "SMS", error: `SMS webhook returned ${res.status}` };
      }
      return { ok: true, channel: "SMS" };
    } catch (err) {
      return { ok: false, channel: "SMS", error: err instanceof Error ? err.message : "SMS webhook failed" };
    }
  }

  // 2. Twilio REST API
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (sid && token && from) {
    try {
      const formattedTo = phone.startsWith("+") ? phone : `+${phone.replace(/\D/g, "")}`;
      const body = new URLSearchParams({ To: formattedTo, From: from, Body: text });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        return { ok: false, channel: "SMS", error: `Twilio error (${res.status}): ${errText.slice(0, 120)}` };
      }
      return { ok: true, channel: "SMS" };
    } catch (err) {
      return { ok: false, channel: "SMS", error: err instanceof Error ? err.message : "Twilio request failed" };
    }
  }

  return { ok: false, error: "No SMS provider configured (TWILIO_* or SMS_WEBHOOK_URL)." };
}

export async function sendEmailFallback(
  to: string,
  subject: string,
  text: string
): Promise<FallbackSendResult> {
  // 1. Resend API
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "School Updates <onboarding@resend.dev>",
          to: [to],
          subject,
          text,
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        return { ok: false, channel: "EMAIL", error: `Resend error (${res.status}): ${errText.slice(0, 120)}` };
      }
      return { ok: true, channel: "EMAIL" };
    } catch (err) {
      return { ok: false, channel: "EMAIL", error: err instanceof Error ? err.message : "Resend failed" };
    }
  }

  // 2. Nodemailer SMTP
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject,
        text,
      });
      return { ok: true, channel: "EMAIL" };
    } catch (err) {
      return { ok: false, channel: "EMAIL", error: err instanceof Error ? err.message : "SMTP send failed" };
    }
  }

  return { ok: false, error: "No Email provider configured (SMTP_* or RESEND_API_KEY)." };
}

/**
 * Attempts SMS fallback first, then Email fallback (if student.parentEmail exists).
 */
export async function dispatchFallbackForQueueItem(queueId: string): Promise<FallbackSendResult> {
  const item = await prisma.whatsAppQueue.findUnique({
    where: { id: queueId },
    include: {
      student: {
        select: { name: true, parentEmail: true },
      },
    },
  });

  if (!item) {
    return { ok: false, error: "Queue item not found." };
  }

  const errors: string[] = [];

  if (isSmsConfigured() && item.phone) {
    const smsRes = await sendSmsFallback(item.phone, item.message);
    if (smsRes.ok) {
      await prisma.whatsAppQueue.update({
        where: { id: item.id },
        data: { fallbackChannel: "SMS", fallbackStatus: "SENT", fallbackError: null },
      });
      return smsRes;
    }
    if (smsRes.error) errors.push(smsRes.error);
  }

  if (isEmailConfigured() && item.student?.parentEmail) {
    const subject = `School Update for ${item.student.name}`;
    const emailRes = await sendEmailFallback(item.student.parentEmail, subject, item.message);
    if (emailRes.ok) {
      await prisma.whatsAppQueue.update({
        where: { id: item.id },
        data: { fallbackChannel: "EMAIL", fallbackStatus: "SENT", fallbackError: null },
      });
      return emailRes;
    }
    if (emailRes.error) errors.push(emailRes.error);
  }

  const errorMessage =
    errors.length > 0
      ? errors.join("; ")
      : !isSmsConfigured() && !isEmailConfigured()
      ? "Neither SMS nor Email provider is configured."
      : "No parentEmail on file and SMS not configured.";

  await prisma.whatsAppQueue.update({
    where: { id: item.id },
    data: {
      fallbackChannel: isSmsConfigured() ? "SMS" : isEmailConfigured() ? "EMAIL" : null,
      fallbackStatus: "FAILED",
      fallbackError: errorMessage,
    },
  });

  return { ok: false, error: errorMessage };
}

export async function processFailedWhatsAppFallbacks(limit = 25) {
  const staleCutoff = new Date(Date.now() - 15 * 60 * 1000);
  const candidates = await prisma.whatsAppQueue.findMany({
    where: {
      fallbackStatus: null,
      OR: [
        { status: "FAILED" },
        { status: "PENDING", createdAt: { lt: staleCutoff } },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true },
  });

  let sent = 0;
  let failed = 0;
  for (const item of candidates) {
    const res = await dispatchFallbackForQueueItem(item.id);
    if (res.ok) sent++;
    else failed++;
  }

  logger.info("Processed WhatsApp fallbacks", { total: candidates.length, sent, failed });
  return { total: candidates.length, sent, failed };
}
