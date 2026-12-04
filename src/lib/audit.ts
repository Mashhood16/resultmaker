import prisma from "@/lib/prisma";
import { logger } from "@/lib/logger";

export type AuditAction =
  | "GRADE_UPDATE"
  | "SCORE_CREATE"
  | "SCORE_DELETE"
  | "WHATSAPP_QUEUE"
  | "SCHOOL_SETTINGS_UPDATE"
  | "BILLING_UPDATE";

export interface LogAuditInput {
  schoolId: string;
  actorId?: string | null;
  actorName?: string | null;
  actorRole?: string | null;
  action: AuditAction | string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

/**
 * Non-throwing audit logger. Writes to the AuditLog table and structured logger.
 */
export async function logAudit(input: LogAuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        schoolId: input.schoolId,
        actorId: input.actorId ?? null,
        actorName: input.actorName || "System",
        actorRole: input.actorRole || "system",
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
    });
  } catch (error) {
    logger.error("Failed to write AuditLog", {
      action: input.action,
      entityType: input.entityType,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
