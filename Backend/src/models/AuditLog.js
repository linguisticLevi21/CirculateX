/**
 * models/AuditLog.js
 *
 * Immutable event log persisted by the Kafka/Event consumer worker.
 * Tracks every borrow request & escrow state transition for auditability.
 */

const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true, index: true },
    eventType: { type: String, required: true, index: true },
    entityId: { type: String, required: true, index: true },
    actorId: { type: String, default: null },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    transport: { type: String, enum: ['kafka', 'local-bus'], default: 'local-bus' },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
