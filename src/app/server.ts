import Fastify from "fastify";
import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import { registerHttpPlugins } from "../plugins/http.js";
import { buildAppContext } from "./container.js";
import { merchantRoutes } from "../modules/merchant/routes/merchant.routes.js";
import { healthRoutes } from "../modules/health/health.routes.js";
import { metricsRoutes } from "../modules/metrics/metrics.routes.js";

export const buildServer = async () => {
  const fastify = Fastify({
    logger,
    disableRequestLogging: false
  });

  fastify.decorate("appContext", buildAppContext());

  await registerHttpPlugins(fastify);
  await fastify.register(healthRoutes);
  await fastify.register(metricsRoutes);
  await fastify.register(merchantRoutes);

  fastify.setErrorHandler((error, request, reply) => {
    request.log.error({ error }, "Request failed");

    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({
        error: error.code,
        message: error.message,
        details: error.details
      });
    }

    return reply.code(500).send({
      error: "INTERNAL_ERROR",
      message: env.NODE_ENV === "production" ? "Internal Server Error" : error instanceof Error ? error.message : "Unknown error"
    });
  });

  return fastify;
};
