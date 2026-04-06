const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema(
  {
    from: { type: String, required: true },
    to: { type: String, required: true },
    cc: [{ type: String }],
    bcc: [{ type: String }],
    subject: { type: String, required: true },
    body: { type: String, required: true },
    htmlBody: { type: String },
    status: {
      type: String,
      enum: ['draft', 'sent', 'failed', 'received'],
      default: 'draft',
    },
    direction: {
      type: String,
      enum: ['inbound', 'outbound'],
      default: 'outbound',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      default: null,
    },
    attachments: [
      {
        filename: String,
        url: String,
        size: Number,
      },
    ],
    sentAt: { type: Date },
    openedAt: { type: Date },
    isRead: { type: Boolean, default: false },
    threadId: { type: String, default: null },
  },
  { timestamps: true }
);

emailSchema.index({ from: 'text', to: 'text', subject: 'text' });

module.exports = mongoose.model('Email', emailSchema);
