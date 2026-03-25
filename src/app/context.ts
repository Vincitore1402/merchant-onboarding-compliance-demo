import type { Env } from "../config/env.js";
import type { ReadinessService } from "../modules/health/readiness.service.js";
import type { MerchantService } from "../modules/merchant/services/merchant.service.js";

export interface AppContext {
  config: Env;
  merchantService: MerchantService;
  readinessService: ReadinessService;
}
