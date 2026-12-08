import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "Cron secret not configured" }, { status: 503 });
  }
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_WHATSAPP_API_URL?.replace(/\/+$/, "");
  if (!baseUrl) {
    return NextResponse.json({
      ok: false,
      skipped: true,
      reason: "NEXT_PUBLIC_WHATSAPP_API_URL is not configured",
    });
  }

  const startedAt = Date.now();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(`${baseUrl}/`, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeoutId);

    const latencyMs = Date.now() - startedAt;
    logger.info("WhatsApp Render ping completed", { status: res.status, latencyMs });

    return NextResponse.json({
      ok: res.ok,
      status: res.status,
      latencyMs,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    logger.warn("WhatsApp Render ping failed", {
      latencyMs,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        ok: false,
        latencyMs,
        error: error instanceof Error ? error.message : "Ping failed",
      },
      { status: 502 }
    );
  }
}
