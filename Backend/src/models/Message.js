/**
 * models/Message.js
 *
 * A Message belongs to a BorrowRequest conversation.
 * Borrower and lender chat here to arrange pickup/dropoff.
 *
 * Design: Simple append-only messages. No editing or deletion for now.
 * Socket.io emits new messages in real-time; this DB record is the source of truth.
 */

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRequest',
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Index for fast chat history lookup — most common query: "give me all messages for requestId, sorted by time"
messageSchema.index({ requestId: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);
module.exports = Message;
