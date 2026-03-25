export interface MerchantCreatedEvent {
  eventId: string;
  eventType: "merchant.created";
  merchantId: string;
  externalId: string;
  status: string;
  occurredAt: string;
}

export interface MerchantEvaluatedEvent {
  eventId: string;
  eventType: "merchant.evaluated";
  merchantId: string;
  status: string;
  result: string;
  reason: string;
  rulesetVersion: string;
  occurredAt: string;
}
