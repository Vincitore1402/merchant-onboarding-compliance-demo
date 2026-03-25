import { index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

export const merchants = pgTable(
  "merchants",
  {
    id: uuid("id").primaryKey(),
    externalId: varchar("external_id", { length: 64 }).notNull(),
    legalName: varchar("legal_name", { length: 255 }).notNull(),
    country: varchar("country", { length: 2 }).notNull(),
    status: varchar("status", { length: 32 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    externalIdUnique: uniqueIndex("merchants_external_id_idx").on(table.externalId),
    statusIdx: index("merchants_status_idx").on(table.status),
    createdAtIdx: index("merchants_created_at_idx").on(table.createdAt)
  })
);

export const onboardingChecks = pgTable(
  "onboarding_checks",
  {
    id: uuid("id").primaryKey(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "cascade" }),
    rulesetVersion: varchar("ruleset_version", { length: 32 }).notNull(),
    result: varchar("result", { length: 32 }).notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    merchantIdIdx: index("onboarding_checks_merchant_id_idx").on(table.merchantId),
    createdAtIdx: index("onboarding_checks_created_at_idx").on(table.createdAt)
  })
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "cascade" }),
    action: varchar("action", { length: 64 }).notNull(),
    actor: varchar("actor", { length: 128 }).notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    merchantIdIdx: index("audit_logs_merchant_id_idx").on(table.merchantId),
    actionIdx: index("audit_logs_action_idx").on(table.action),
    createdAtIdx: index("audit_logs_created_at_idx").on(table.createdAt)
  })
);

export type MerchantRow = typeof merchants.$inferSelect;
export type NewMerchantRow = typeof merchants.$inferInsert;
export type OnboardingCheckRow = typeof onboardingChecks.$inferSelect;
export type NewOnboardingCheckRow = typeof onboardingChecks.$inferInsert;
export type AuditLogRow = typeof auditLogs.$inferSelect;
export type NewAuditLogRow = typeof auditLogs.$inferInsert;
