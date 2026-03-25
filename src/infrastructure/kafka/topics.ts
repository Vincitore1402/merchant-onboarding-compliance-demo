export const kafkaTopics = {
  merchantCreated: "merchant.created",
  merchantEvaluated: "merchant.evaluated"
} as const;

export type KafkaTopic = (typeof kafkaTopics)[keyof typeof kafkaTopics];
