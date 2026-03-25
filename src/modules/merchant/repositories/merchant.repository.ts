import { desc, eq } from "drizzle-orm";
import { db } from "../../../infrastructure/db/client.js";
import { merchants, type MerchantRow, type NewMerchantRow } from "../../../infrastructure/db/schema.js";

export class MerchantRepository {
  async create(input: NewMerchantRow): Promise<MerchantRow> {
    const [merchant] = await db.insert(merchants).values(input).returning();
    return merchant;
  }

  async findById(id: string): Promise<MerchantRow | undefined> {
    const [merchant] = await db.select().from(merchants).where(eq(merchants.id, id)).limit(1);
    return merchant;
  }

  async updateStatus(id: string, status: MerchantRow["status"]): Promise<MerchantRow | undefined> {
    const [merchant] = await db
      .update(merchants)
      .set({ status, updatedAt: new Date() })
      .where(eq(merchants.id, id))
      .returning();

    return merchant;
  }

  async listRecent(limit = 10): Promise<MerchantRow[]> {
    return db.select().from(merchants).orderBy(desc(merchants.createdAt)).limit(limit);
  }
}
