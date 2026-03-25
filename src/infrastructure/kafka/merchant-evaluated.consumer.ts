import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";
import { kafkaConsumer } from "./kafka.js";
import type { MerchantEvaluatedEvent } from "./types.js";

const processedEventIds = new Set<string>();

export const startMerchantEvaluatedConsumer = async (): Promise<void> => {
  await kafkaConsumer.connect();
  await kafkaConsumer.subscribe({ topic: env.KAFKA_TOPIC_MERCHANT_EVALUATED, fromBeginning: false });

  await kafkaConsumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      if (!message.value) {
        return;
      }

      const event = JSON.parse(message.value.toString()) as MerchantEvaluatedEvent;

      if (processedEventIds.has(event.eventId)) {
        logger.info({ eventId: event.eventId }, "Skipping duplicate merchant.evaluated event");
        return;
      }

      processedEventIds.add(event.eventId);

      logger.info(
        {
          topic,
          partition,
          offset: message.offset,
          merchantId: event.merchantId,
          result: event.result,
          status: event.status
        },
        "Consumed merchant.evaluated event"
      );

      if (processedEventIds.size > 1000) {
        const oldest = processedEventIds.values().next().value;
        if (oldest) {
          processedEventIds.delete(oldest);
        }
      }
    }
  });
};
