import { ConflictError, NotFoundError } from "../../../lib/errors.js";
import { generateId } from "../../../lib/utils.js";
import { metrics } from "../../../lib/metrics.js";
import { env } from "../../../config/env.js";
import { MerchantRepository } from "../repositories/merchant.repository.js";
import { AuditLogRepository } from "../repositories/audit-log.repository.js";
import { OnboardingCheckRepository } from "../repositories/onboarding-check.repository.js";
import type { CreateMerchantInput, OnboardingResult } from "../domain/merchant.js";
import { KafkaEventBus } from "../../../infrastructure/kafka/event-bus.js";
import type { MerchantCreatedEvent, MerchantEvaluatedEvent } from "../../../infrastructure/kafka/types.js";
import { RulesGrpcClient } from "../../../infrastructure/grpc/rules.client.js";
import { kafkaTopics } from "../../../infrastructure/kafka/topics.js";

export class MerchantService {
  constructor(
    private readonly merchantRepository: MerchantRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly onboardingCheckRepository: OnboardingCheckRepository,
    private readonly eventBus: KafkaEventBus,
    private readonly rulesClient: RulesGrpcClient
  ) {}

  async createMerchant(input: CreateMerchantInput, actor = "api"): Promise<{ merchant: Awaited<ReturnType<MerchantRepository["create"]>> }> {
    const merchant = await this.merchantRepository.create({
      id: generateId(),
      externalId: input.externalId,
      legalName: input.legalName,
      country: input.country,
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await this.auditLogRepository.create({
      id: generateId(),
      merchantId: merchant.id,
      action: "merchant.created",
      actor,
      metadata: {
        externalId: merchant.externalId,
        country: merchant.country
      },
      createdAt: new Date()
    });

    const event: MerchantCreatedEvent = {
      eventId: generateId(),
      eventType: "merchant.created",
      merchantId: merchant.id,
      externalId: merchant.externalId,
      status: merchant.status,
      occurredAt: new Date().toISOString()
    };

    await this.eventBus.publish(env.KAFKA_TOPIC_MERCHANT_CREATED ?? kafkaTopics.merchantCreated, event);
    metrics.increment("merchants_created_total");

    return { merchant };
  }

  async getMerchantDetails(id: string): Promise<{
    merchant: Awaited<ReturnType<MerchantRepository["findById"]>>;
    checks: Awaited<ReturnType<OnboardingCheckRepository["listByMerchantId"]>>;
    auditLogs: Awaited<ReturnType<AuditLogRepository["listByMerchantId"]>>;
  }> {
    const merchant = await this.merchantRepository.findById(id);

    if (!merchant) {
      throw new NotFoundError(`Merchant ${id} not found`);
    }

    const [checks, auditLogs] = await Promise.all([
      this.onboardingCheckRepository.listByMerchantId(id, 5),
      this.auditLogRepository.listByMerchantId(id, 10)
    ]);

    return { merchant, checks, auditLogs };
  }

  async evaluateMerchant(id: string, actor = "compliance-engine"): Promise<{
    merchant: Awaited<ReturnType<MerchantRepository["updateStatus"]>>;
    check: Awaited<ReturnType<OnboardingCheckRepository["create"]>>;
  }> {
    const merchant = await this.merchantRepository.findById(id);

    if (!merchant) {
      throw new NotFoundError(`Merchant ${id} not found`);
    }

    const evaluation = await this.rulesClient.evaluateMerchant({
      merchantId: merchant.id,
      legalName: merchant.legalName,
      country: merchant.country
    });

    const result = evaluation.decision as OnboardingResult;

    const check = await this.onboardingCheckRepository.create({
      id: generateId(),
      merchantId: merchant.id,
      rulesetVersion: evaluation.rulesetVersion,
      result,
      reason: evaluation.reason,
      createdAt: new Date()
    });

    const updatedMerchant = await this.merchantRepository.updateStatus(merchant.id, result);

    if (!updatedMerchant) {
      throw new ConflictError(`Merchant ${id} could not be updated`);
    }

    await this.auditLogRepository.create({
      id: generateId(),
      merchantId: merchant.id,
      action: "merchant.evaluated",
      actor,
      metadata: {
        previousStatus: merchant.status,
        newStatus: updatedMerchant.status,
        result,
        reason: evaluation.reason,
        rulesetVersion: evaluation.rulesetVersion
      },
      createdAt: new Date()
    });

    const event: MerchantEvaluatedEvent = {
      eventId: generateId(),
      eventType: "merchant.evaluated",
      merchantId: merchant.id,
      status: updatedMerchant.status,
      result,
      reason: evaluation.reason,
      rulesetVersion: evaluation.rulesetVersion,
      occurredAt: new Date().toISOString()
    };

    await this.eventBus.publish(env.KAFKA_TOPIC_MERCHANT_EVALUATED ?? kafkaTopics.merchantEvaluated, event);
    metrics.increment("merchants_evaluated_total");

    return {
      merchant: updatedMerchant,
      check
    };
  }

  close(): void {
    this.rulesClient.close();
  }
}
