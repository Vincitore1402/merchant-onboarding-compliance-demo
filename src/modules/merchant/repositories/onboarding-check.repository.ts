import { desc, eq } from "drizzle-orm";
import { db } from "../../../infrastructure/db/client.js";
import { onboardingChecks, type NewOnboardingCheckRow, type OnboardingCheckRow } from "../../../infrastructure/db/schema.js";

export class OnboardingCheckRepository {
  async create(input: NewOnboardingCheckRow): Promise<OnboardingCheckRow> {
    const [check] = await db.insert(onboardingChecks).values(input).returning();
    return check;
  }

  async listByMerchantId(merchantId: string, limit = 5): Promise<OnboardingCheckRow[]> {
    return db
      .select()
      .from(onboardingChecks)
      .where(eq(onboardingChecks.merchantId, merchantId))
      .orderBy(desc(onboardingChecks.createdAt))
      .limit(limit);
  }
}
