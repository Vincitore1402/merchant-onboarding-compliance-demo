import { env } from "../config/env.js";
import { KafkaEventBus } from "../infrastructure/kafka/event-bus.js";
import { RulesGrpcClient } from "../infrastructure/grpc/rules.client.js";
import { ReadinessService } from "../modules/health/readiness.service.js";
import { AuditLogRepository } from "../modules/merchant/repositories/audit-log.repository.js";
import { MerchantRepository } from "../modules/merchant/repositories/merchant.repository.js";
import { OnboardingCheckRepository } from "../modules/merchant/repositories/onboarding-check.repository.js";
import { MerchantService } from "../modules/merchant/services/merchant.service.js";
import type { AppContext } from "./context.js";

export const buildAppContext = (): AppContext => {
  const merchantRepository = new MerchantRepository();
  const auditLogRepository = new AuditLogRepository();
  const onboardingCheckRepository = new OnboardingCheckRepository();
  const eventBus = new KafkaEventBus();
  const rulesClient = new RulesGrpcClient();
  const readinessService = new ReadinessService();

  const merchantService = new MerchantService(
    merchantRepository,
    auditLogRepository,
    onboardingCheckRepository,
    eventBus,
    rulesClient
  );

  return {
    config: env,
    merchantService,
    readinessService
  };
};
