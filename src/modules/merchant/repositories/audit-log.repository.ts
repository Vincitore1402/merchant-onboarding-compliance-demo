import { desc, eq } from "drizzle-orm";
import { db } from "../../../infrastructure/db/client.js";
import { auditLogs, type AuditLogRow, type NewAuditLogRow } from "../../../infrastructure/db/schema.js";

export class AuditLogRepository {
  async create(input: NewAuditLogRow): Promise<AuditLogRow> {
    const [auditLog] = await db.insert(auditLogs).values(input).returning();
    return auditLog;
  }

  async listByMerchantId(merchantId: string, limit = 20): Promise<AuditLogRow[]> {
    return db.select().from(auditLogs).where(eq(auditLogs.merchantId, merchantId)).orderBy(desc(auditLogs.createdAt)).limit(limit);
  }
}
