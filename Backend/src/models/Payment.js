/**
 * models/Payment.js
 *
 * Full payment & transaction audit trail for CirculateX peer-to-peer marketplace.
 *
 * BREAKDOWN:
 *   - rentalCost: Days * pricePerDay (released to lender upon safe return)
 *   - depositAmount: Security deposit held securely in Escrow Vault
 *   - platformFee: CirculateX trust & damage protection fee (default: ₹49)
 *   - totalPaid: rentalCost + depositAmount + platformFee
 *
 * PAYMENT METHODS:
 *   - UPI (GPay, PhonePe, Paytm, BHIM)
 *   - CARD (Credit / Debit Card)
 *   - NETBANKING (Direct Net Banking)
 *   - WALLET (CirculateX Balance / Escrow credits)
 */

const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    paymentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      required: true,
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    borrowerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    lenderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rentalCost: {
      type: Number,
      required: true,
      min: 0,
    },
    depositAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    platformFee: {
      type: Number,
      default: 49,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    method: {
      type: String,
      enum: ['UPI', 'CARD', 'NETBANKING', 'WALLET'],
      default: 'UPI',
    },
    paymentDetails: {
      upiId: { type: String, default: '' },
      cardLast4: { type: String, default: '' },
      cardNetwork: { type: String, default: '' },
      bankName: { type: String, default: '' },
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'PENDING', 'FAILED', 'REFUNDED'],
      default: 'SUCCESS',
    },
    escrowStatus: {
      type: String,
      enum: ['HELD', 'RELEASED', 'DISPUTED', 'FORFEITED', 'REFUNDED'],
      default: 'HELD',
    },
    notes: {
      type: String,
      default: '',
    },
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
