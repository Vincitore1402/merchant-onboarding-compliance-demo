import { Kafka, logLevel, type Admin, type Consumer, type Producer } from "kafkajs";
import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";

const kafka = new Kafka({
  clientId: env.KAFKA_CLIENT_ID,
  brokers: env.kafkaBrokers,
  logLevel: logLevel.NOTHING
});

export const kafkaAdmin: Admin = kafka.admin();
export const kafkaProducer: Producer = kafka.producer({
  allowAutoTopicCreation: false,
  retry: {
    retries: 5
  }
});
export const kafkaConsumer: Consumer = kafka.consumer({
  groupId: env.KAFKA_CONSUMER_GROUP
});

export const ensureKafkaTopics = async (topics: string[]): Promise<void> => {
  await kafkaAdmin.connect();

  try {
    await kafkaAdmin.createTopics({
      waitForLeaders: true,
      topics: topics.map((topic) => ({
        topic,
        numPartitions: 1,
        replicationFactor: 1
      }))
    });
  } finally {
    await kafkaAdmin.disconnect();
  }
};

export const connectKafka = async (): Promise<void> => {
  await kafkaProducer.connect();
  logger.info({ brokers: env.kafkaBrokers }, "Kafka producer connected");
};

export const disconnectKafka = async (): Promise<void> => {
  await kafkaProducer.disconnect();
  await kafkaConsumer.disconnect().catch(() => undefined);
};
