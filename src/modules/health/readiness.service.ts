import { dbClient } from "../../infrastructure/db/client.js";
import { kafkaAdmin } from "../../infrastructure/kafka/kafka.js";
import { withTimeout } from "../../lib/utils.js";
import { env } from "../../config/env.js";

interface DependencyStatus {
  name: string;
  ok: boolean;
  details?: string;
}

export class ReadinessService {
  async check(): Promise<{ ready: boolean; dependencies: DependencyStatus[]; checkedAt: string }> {
    const dependencies = await Promise.all([
      this.checkDatabase(),
      this.checkKafka()
    ]);

    return {
      ready: dependencies.every((dependency) => dependency.ok),
      dependencies,
      checkedAt: new Date().toISOString()
    };
  }

  private async checkDatabase(): Promise<DependencyStatus> {
    try {
      await withTimeout(dbClient`select 1`, env.READINESS_TIMEOUT_MS, "database readiness");
      return { name: "postgres", ok: true };
    } catch (error) {
      return { name: "postgres", ok: false, details: error instanceof Error ? error.message : "Unknown error" };
    }
  }

  private async checkKafka(): Promise<DependencyStatus> {
    try {
      await withTimeout(
        (async () => {
          await kafkaAdmin.connect();
          await kafkaAdmin.fetchTopicMetadata();
          await kafkaAdmin.disconnect();
        })(),
        env.READINESS_TIMEOUT_MS,
        "kafka readiness"
      );

      return { name: "kafka", ok: true };
    } catch (error) {
      return { name: "kafka", ok: false, details: error instanceof Error ? error.message : "Unknown error" };
    }
  }
}
