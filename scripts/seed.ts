import "dotenv/config";
import { dbClient } from "../src/infrastructure/db/client.js";
import { auditLogs, merchants } from "../src/infrastructure/db/schema.js";
import { generateId } from "../src/lib/utils.js";

const run = async (): Promise<void> => {
  const merchantId = generateId();

  await dbClient.begin(async (transaction) => {
    await transaction`
      insert into merchants (id, external_id, legal_name, country, status, created_at, updated_at)
      values (${merchantId}, ${"ext_seed_001"}, ${"Seeded Merchant LLC"}, ${"US"}, ${"pending"}, now(), now())
      on conflict (external_id) do nothing
    `;

    await transaction`
      insert into audit_logs (id, merchant_id, action, actor, metadata, created_at)
      values (${generateId()}, ${merchantId}, ${"merchant.seeded"}, ${"seed-script"}, ${JSON.stringify({ source: "scripts/seed.ts" })}::jsonb, now())
      on conflict do nothing
    `;
  });

  console.log("Seed completed");
  await dbClient.end({ timeout: 5 });
};

run().catch(async (error) => {
  console.error("Seed failed", error);
  await dbClient.end({ timeout: 5 });
  process.exit(1);
});
