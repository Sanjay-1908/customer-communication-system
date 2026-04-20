require('dotenv').config({ path: 'd:/customer-communication-system/ccs1/server/.env' });
const mongoose = require('mongoose');
const Chat = require('./models/chat.model');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const chats = await Chat.find().populate('customer assignedAgent messages.sender');
  for (const chat of chats) {
    if (chat.messages.length > 0) {
      console.log('Chat:', chat._id, 'Customer:', chat.customer?.name);
      for (const msg of chat.messages) {
        console.log(`  Msg: "${msg.content}", type: ${msg.senderType}, sender: ${msg.sender?.name || msg.sender}`);
      }
    }
  }
  process.exit();
});
