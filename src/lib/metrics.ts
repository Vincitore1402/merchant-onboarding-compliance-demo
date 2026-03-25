type CounterMap = Record<string, number>;

class MetricsRegistry {
  private counters: CounterMap = {
    http_requests_total: 0,
    merchants_created_total: 0,
    merchants_evaluated_total: 0,
    kafka_publish_failures_total: 0
  };

  increment(metric: keyof CounterMap, value = 1): void {
    this.counters[metric] = (this.counters[metric] ?? 0) + value;
  }

  snapshot(): CounterMap {
    return { ...this.counters };
  }

  toPrometheus(): string {
    return Object.entries(this.counters)
      .map(([key, value]) => `${key} ${value}`)
      .join("\n");
  }
}

export const metrics = new MetricsRegistry();
