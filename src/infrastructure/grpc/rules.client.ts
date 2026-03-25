import grpc from "@grpc/grpc-js";
import { env } from "../../config/env.js";
import { rulesProto, type EvaluateMerchantRequest, type EvaluateMerchantResponse } from "./proto.js";

type RulesServiceClient = InstanceType<typeof rulesProto.compliance.rules.v1.RulesService>;

export class RulesGrpcClient {
  private readonly client: RulesServiceClient;

  constructor() {
    this.client = new rulesProto.compliance.rules.v1.RulesService(env.GRPC_RULES_TARGET, grpc.credentials.createInsecure());
  }

  evaluateMerchant(request: EvaluateMerchantRequest): Promise<EvaluateMerchantResponse> {
    return new Promise((resolve, reject) => {
      this.client.EvaluateMerchant(request, (error, response) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(response);
      });
    });
  }

  async healthcheck(): Promise<void> {
    await this.evaluateMerchant({
      merchantId: "00000000-0000-0000-0000-000000000000",
      legalName: "Healthcheck Merchant",
      country: "US"
    });
  }

  close(): void {
    this.client.close();
  }
}
