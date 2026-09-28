/**
 * models/Dispute.js
 *
 * A Dispute is filed when there is a disagreement about item condition,
 * a no-show, or a fraudulent listing. Admin resolves it.
 *
 * States: OPEN → UNDER_REVIEW → RESOLVED | DISMISSED
 */

const mongoose = require('mongoose');

const DISPUTE_STATUSES = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'];
const DISPUTE_TYPES = ['ITEM_DAMAGED', 'ITEM_NOT_RETURNED', 'FAKE_LISTING', 'NO_SHOW', 'OTHER'];

const disputeSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      required: true,
    },
    filedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: DISPUTE_TYPES,
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Dispute description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    evidenceUrls: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: DISPUTE_STATUSES,
      default: 'OPEN',
    },
    adminNote: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolution: {
      type: String,
      enum: ['DEPOSIT_RELEASED', 'DEPOSIT_WITHHELD', 'PARTIAL_REFUND', 'NO_ACTION', null],
      default: null,
    },
  },
  { timestamps: true }
);

disputeSchema.index({ requestId: 1 });
disputeSchema.index({ filedBy: 1 });
disputeSchema.index({ status: 1 });

const Dispute = mongoose.model('Dispute', disputeSchema);
module.exports = Dispute;
