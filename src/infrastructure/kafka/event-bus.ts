import { env } from "../../config/env.js";
import { metrics } from "../../lib/metrics.js";
import { logger } from "../../lib/logger.js";
import { kafkaProducer } from "./kafka.js";
import type { MerchantCreatedEvent, MerchantEvaluatedEvent } from "./types.js";

type PublishableEvent = MerchantCreatedEvent | MerchantEvaluatedEvent;

export class KafkaEventBus {
  async publish(topic: string, event: PublishableEvent): Promise<void> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await kafkaProducer.send({
          topic,
          messages: [
            {
              key: event.merchantId,
              value: JSON.stringify(event),
              headers: {
                "x-event-type": event.eventType
              }
            }
          ]
        });

        return;
      } catch (error) {
        lastError = error;
        metrics.increment("kafka_publish_failures_total");
        logger.warn({ attempt, topic, error }, "Kafka publish failed");
        await new Promise((resolve) => setTimeout(resolve, attempt * 250));
      }
    }

    logger.error({ topic, brokers: env.kafkaBrokers, error: lastError }, "Kafka publish exhausted retries");
    throw lastError;
  }
}
