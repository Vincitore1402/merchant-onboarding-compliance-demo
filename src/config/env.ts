import { config as loadEnv } from "dotenv";
import { z } from "zod";

loadEnv();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_NAME: z.string().default("merchant-onboarding-compliance-demo"),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  DATABASE_URL: z.string().min(1),
  KAFKA_BROKERS: z.string().min(1),
  KAFKA_CLIENT_ID: z.string().default("merchant-onboarding-compliance-demo"),
  KAFKA_TOPIC_MERCHANT_CREATED: z.string().default("merchant.created"),
  KAFKA_TOPIC_MERCHANT_EVALUATED: z.string().default("merchant.evaluated"),
  KAFKA_CONSUMER_GROUP: z.string().default("merchant-onboarding-compliance-consumer"),
  GRPC_RULES_HOST: z.string().default("0.0.0.0"),
  GRPC_RULES_PORT: z.coerce.number().int().positive().default(50051),
  GRPC_RULES_TARGET: z.string().default("localhost:50051"),
  RESTRICTED_COUNTRIES: z.string().default("IR,KP,SY"),
  MANUAL_REVIEW_KEYWORDS: z.string().default("sanction,casino,mixer"),
  READINESS_TIMEOUT_MS: z.coerce.number().int().positive().default(3000)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

const splitCsv = (value: string): string[] =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const env = {
  ...parsed.data,
  kafkaBrokers: splitCsv(parsed.data.KAFKA_BROKERS),
  restrictedCountries: splitCsv(parsed.data.RESTRICTED_COUNTRIES).map((country) => country.toUpperCase()),
  manualReviewKeywords: splitCsv(parsed.data.MANUAL_REVIEW_KEYWORDS).map((keyword) => keyword.toLowerCase())
} as const;

export type Env = typeof env;
