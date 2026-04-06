const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    senderType: { type: String, enum: ['agent', 'customer', 'system'], default: 'agent' },
    content: { type: String, required: true },
    type: { type: String, enum: ['text', 'image', 'file', 'system'], default: 'text' },
    fileUrl: { type: String },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const chatSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'waiting', 'resolved', 'closed'],
      default: 'active',
    },
    messages: [messageSchema],
    lastMessage: {
      content: String,
      timestamp: Date,
    },
    unreadCount: {
      type: Number,
      default: 0,
    },
    subject: {
      type: String,
      default: 'General Inquiry',
    },
    feedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String },
      createdAt: { type: Date }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Chat', chatSchema);
