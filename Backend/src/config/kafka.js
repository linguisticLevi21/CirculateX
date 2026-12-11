/**
 * config/kafka.js
 *
 * Kafka event producer + local EventEmitter fallback.
 * When KAFKA_BROKERS is configured and reachable, events stream via Kafka;
 * otherwise events flow through an async in-process EventEmitter so the
 * consumer pipeline and audit logs work seamlessly without external brokers.
 */

const { EventEmitter } = require('events');
const { Kafka, logLevel } = require('kafkajs');

const TOPICS = {
  REQUEST_EVENTS: 'circulatex.request.events',
  ESCROW_EVENTS: 'circulatex.escrow.events',
};

const localBus = new EventEmitter();
let kafka = null;
let producer = null;
let consumer = null;
let kafkaReady = false;
const metrics = { published: 0, consumed: 0 };

const initKafka = async (onMessage) => {
  const brokersEnv = process.env.KAFKA_BROKERS;

  // Always wire local bus fallback handler
  if (onMessage) {
    Object.values(TOPICS).forEach((topic) => {
      localBus.on(topic, async (event) => {
        metrics.consumed += 1;
        await onMessage(topic, event, 'local-bus');
      });
    });
  }

  if (!brokersEnv) {
    console.log('ℹ️  KAFKA_BROKERS not set — using async local event bus fallback');
    return;
  }

  try {
    const brokers = brokersEnv.split(',').map((b) => b.trim()).filter(Boolean);
    kafka = new Kafka({
      clientId: 'circulatex-api',
      brokers,
      logLevel: logLevel.WARN,
      retry: { initialRetryTime: 300, retries: 2 },
    });

    producer = kafka.producer();
    await producer.connect();

    if (onMessage) {
      consumer = kafka.consumer({ groupId: 'circulatex-audit-workers' });
      await consumer.connect();
      await consumer.subscribe({ topic: TOPICS.REQUEST_EVENTS, fromBeginning: false });
      await consumer.subscribe({ topic: TOPICS.ESCROW_EVENTS, fromBeginning: false });

      await consumer.run({
        eachMessage: async ({ topic, message }) => {
          try {
            const parsed = JSON.parse(message.value.toString());
            metrics.consumed += 1;
            await onMessage(topic, parsed, 'kafka');
          } catch (err) {
            console.warn('Kafka consumer parse error:', err.message);
          }
        },
      });
    }

    kafkaReady = true;
    console.log(`✅ Kafka connected (${brokers.join(', ')})`);
  } catch (err) {
    console.warn('⚠️  Kafka unavailable, using async local event bus:', err.message);
    kafkaReady = false;
  }
};

const publishEvent = async (topic, eventType, { entityId, actorId = null, payload = {} }) => {
  const event = {
    eventType,
    entityId: String(entityId),
    actorId: actorId ? String(actorId) : null,
    payload,
    timestamp: new Date().toISOString(),
  };

  metrics.published += 1;

  if (kafkaReady && producer) {
    try {
      await producer.send({
        topic,
        messages: [{ key: String(entityId), value: JSON.stringify(event) }],
      });
      return;
    } catch (err) {
      console.warn('Kafka publish failed, falling back to local bus:', err.message);
    }
  }

  setImmediate(() => localBus.emit(topic, event));
};

const getKafkaStatus = () => ({
  mode: kafkaReady ? 'kafka' : 'local-event-bus',
  topics: Object.values(TOPICS),
  ...metrics,
});

module.exports = {
  TOPICS,
  initKafka,
  publishEvent,
  getKafkaStatus,
};
