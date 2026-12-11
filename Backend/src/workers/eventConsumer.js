/**
 * workers/eventConsumer.js
 *
 * Consumes request & escrow domain events asynchronously.
 * Persists immutable AuditLog records and sends non-blocking email notifications.
 */

const AuditLog = require('../models/AuditLog');
const sendEmail = require('../utils/sendEmail');

const handleDomainEvent = async (topic, event, transport) => {
  try {
    await AuditLog.create({
      topic,
      eventType: event.eventType,
      entityId: event.entityId,
      actorId: event.actorId,
      payload: event.payload,
      transport,
    });

    if (event.payload?.notifyEmail && process.env.SMTP_USER && process.env.SMTP_PASS) {
      await sendEmail({
        email: event.payload.notifyEmail,
        subject: event.payload.emailSubject || `CirculateX Update: ${event.eventType}`,
        message: event.payload.emailBody || `Status updated for ${event.entityId}.`,
      }).catch(() => {});
    }
  } catch (err) {
    console.warn(`[EventWorker] Failed processing ${event.eventType}:`, err.message);
  }
};

module.exports = { handleDomainEvent };
