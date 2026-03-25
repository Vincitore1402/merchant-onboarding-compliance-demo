import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import sensible from "@fastify/sensible";
import type { FastifyInstance } from "fastify";
import { metrics } from "../lib/metrics.js";

export const registerHttpPlugins = async (fastify: FastifyInstance): Promise<void> => {
  await fastify.register(cors, { origin: true });
  await fastify.register(helmet);
  await fastify.register(sensible);

  fastify.addHook("onRequest", async (request, reply) => {
    const correlationId = request.headers["x-correlation-id"]?.toString() ?? request.id;
    request.log.info({ correlationId }, "Request received");
    reply.header("x-correlation-id", correlationId);
  });

  fastify.addHook("onResponse", async () => {
    metrics.increment("http_requests_total");
  });
};
