import { Registry, Gauge } from 'prom-client'
const globalMetrics = globalThis as typeof globalThis & { eventhubMetrics?: Registry }
export const registry = globalMetrics.eventhubMetrics ?? new Registry()
if (!globalMetrics.eventhubMetrics) {
  new Gauge({
    name: 'eventhub_frontend_up',
    help: 'EventHub frontend process is running',
    registers: [registry],
  }).set(1)
  globalMetrics.eventhubMetrics = registry
}
