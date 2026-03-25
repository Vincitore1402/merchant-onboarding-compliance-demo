import type { FastifyPluginAsync } from "fastify";
import { ZodError } from "zod";
import { ValidationError } from "../../../lib/errors.js";
import { createMerchantInputSchema, merchantIdParamsSchema } from "../domain/merchant.js";

export const merchantRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post("/merchants", async (request, reply) => {
    try {
      const input = createMerchantInputSchema.parse(request.body);
      const actor = request.headers["x-actor"]?.toString() ?? "api";
      const result = await fastify.appContext.merchantService.createMerchant(input, actor);

      return reply.code(201).send(result);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new ValidationError("Invalid merchant payload", error.flatten());
      }

      throw error;
    }
  });

  fastify.get("/merchants/:id", async (request) => {
    try {
      const params = merchantIdParamsSchema.parse(request.params);
      return fastify.appContext.merchantService.getMerchantDetails(params.id);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new ValidationError("Invalid merchant id", error.flatten());
      }

      throw error;
    }
  });

  fastify.post("/merchants/:id/evaluate", async (request) => {
    try {
      const params = merchantIdParamsSchema.parse(request.params);
      const actor = request.headers["x-actor"]?.toString() ?? "compliance-analyst";

      return fastify.appContext.merchantService.evaluateMerchant(params.id, actor);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new ValidationError("Invalid merchant id", error.flatten());
      }

      throw error;
    }
  });
};
