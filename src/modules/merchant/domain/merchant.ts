import { z } from "zod";

export const merchantStatusSchema = z.enum(["pending", "approved", "rejected", "manual_review"]);
export const onboardingResultSchema = z.enum(["approved", "rejected", "manual_review"]);

export type MerchantStatus = z.infer<typeof merchantStatusSchema>;
export type OnboardingResult = z.infer<typeof onboardingResultSchema>;

export const createMerchantInputSchema = z.object({
  externalId: z.string().min(3).max(64),
  legalName: z.string().min(2).max(255),
  country: z.string().length(2).transform((value) => value.toUpperCase())
});

export const evaluateMerchantParamsSchema = z.object({
  id: z.string().uuid()
});

export const merchantIdParamsSchema = z.object({
  id: z.string().uuid()
});

export type CreateMerchantInput = z.infer<typeof createMerchantInputSchema>;
