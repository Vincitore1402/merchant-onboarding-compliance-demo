import type { FastifyPluginAsync } from "fastify";
import { metrics } from "../../lib/metrics.js";

export const metricsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/metrics", async (_request, reply) => {
    reply.header("content-type", "text/plain; version=0.0.4");
    return metrics.toPrometheus();
  });
};
