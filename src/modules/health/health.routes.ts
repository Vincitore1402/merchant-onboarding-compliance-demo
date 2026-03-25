import type { FastifyPluginAsync } from "fastify";

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/health", async () => ({
    status: "ok",
    service: fastify.appContext.config.APP_NAME,
    timestamp: new Date().toISOString()
  }));

  fastify.get("/ready", async (_request, reply) => {
    const readiness = await fastify.appContext.readinessService.check();

    if (!readiness.ready) {
      return reply.code(503).send(readiness);
    }

    return reply.send(readiness);
  });
};
