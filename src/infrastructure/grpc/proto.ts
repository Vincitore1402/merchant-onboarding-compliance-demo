import path from "node:path";
import { fileURLToPath } from "node:url";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const protoPath = path.resolve(__dirname, "../../../proto/rules.proto");

const packageDefinition = protoLoader.loadSync(protoPath, {
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

export const rulesProto = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;

export interface EvaluateMerchantRequest {
  merchantId: string;
  legalName: string;
  country: string;
}

export interface EvaluateMerchantResponse {
  decision: string;
  reason: string;
  rulesetVersion: string;
}

interface RulesServiceClient extends grpc.Client {
  EvaluateMerchant(
    request: EvaluateMerchantRequest,
    callback: (error: grpc.ServiceError | null, response: EvaluateMerchantResponse) => void
  ): void;
}

interface ProtoGrpcType {
  compliance: {
    rules: {
      v1: {
        RulesService: {
          service: grpc.ServiceDefinition<grpc.UntypedServiceImplementation>;
          new (address: string, credentials: grpc.ChannelCredentials): RulesServiceClient;
        };
      };
    };
  };
}
