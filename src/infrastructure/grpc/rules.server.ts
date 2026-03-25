import grpc from "@grpc/grpc-js";
import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";
import { rulesProto, type EvaluateMerchantRequest, type EvaluateMerchantResponse } from "./proto.js";

const RULESET_VERSION = "2026.03";

const evaluateRules = (request: EvaluateMerchantRequest): EvaluateMerchantResponse => {
  const country = request.country.toUpperCase();
  const legalName = request.legalName.toLowerCase();

  if (env.restrictedCountries.includes(country)) {
    return {
      decision: "rejected",
      reason: `Country ${country} is on the restricted list`,
      rulesetVersion: RULESET_VERSION
    };
  }

  const matchedKeyword = env.manualReviewKeywords.find((keyword) => legalName.includes(keyword));
  if (matchedKeyword) {
    return {
      decision: "manual_review",
      reason: `Legal name matched manual review keyword: ${matchedKeyword}`,
      rulesetVersion: RULESET_VERSION
    };
  }

  return {
    decision: "approved",
    reason: "Merchant passed baseline onboarding rules",
    rulesetVersion: RULESET_VERSION
  };
};

export class RulesGrpcServer {
  private readonly server = new grpc.Server();

  constructor() {
    this.server.addService(rulesProto.compliance.rules.v1.RulesService.service, {
      EvaluateMerchant: (
        call: grpc.ServerUnaryCall<EvaluateMerchantRequest, EvaluateMerchantResponse>,
        callback: grpc.sendUnaryData<EvaluateMerchantResponse>
      ) => {
        const response = evaluateRules(call.request);
        callback(null, response);
      }
    });
  }

  async start(): Promise<void> {
    const bindAddress = `${env.GRPC_RULES_HOST}:${env.GRPC_RULES_PORT}`;

    await new Promise<void>((resolve, reject) => {
      this.server.bindAsync(bindAddress, grpc.ServerCredentials.createInsecure(), (error) => {
        if (error) {
          reject(error);
          return;
        }

        this.server.start();
        logger.info({ bindAddress }, "gRPC RulesService started");
        resolve();
      });
    });
  }

  async stop(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.server.tryShutdown((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
}
