import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { buildServer } from "./app/server.js";
import { connectKafka, disconnectKafka, ensureKafkaTopics } from "./infrastructure/kafka/kafka.js";
import { startMerchantEvaluatedConsumer } from "./infrastructure/kafka/merchant-evaluated.consumer.js";
import { RulesGrpcServer } from "./infrastructure/grpc/rules.server.js";
import { dbClient } from "./infrastructure/db/client.js";

const bootstrap = async (): Promise<void> => {
  const grpcServer = new RulesGrpcServer();
  await grpcServer.start();

  await ensureKafkaTopics([env.KAFKA_TOPIC_MERCHANT_CREATED, env.KAFKA_TOPIC_MERCHANT_EVALUATED]);
  await connectKafka();
  await startMerchantEvaluatedConsumer();

  await dbClient`select 1`;

  const server = await buildServer();

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down application");
    await server.close();
    await grpcServer.stop().catch((error) => logger.warn({ error }, "Failed to stop gRPC server cleanly"));
    server.appContext.merchantService.close();
    await disconnectKafka().catch((error) => logger.warn({ error }, "Failed to disconnect Kafka cleanly"));
    await dbClient.end({ timeout: 5 });
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  await server.listen({
    host: "0.0.0.0",
    port: env.PORT
  });

  logger.info({ port: env.PORT }, "HTTP server started");
};

bootstrap().catch((error) => {
  logger.error({ error }, "Application failed to start");
  process.exit(1);
});
