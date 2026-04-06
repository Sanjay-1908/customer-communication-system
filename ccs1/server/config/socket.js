const socketHandler = (io) => {
  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User joins with their userId
    socket.on('user:join', (userId) => {
      onlineUsers.set(userId, socket.id);
      socket.join(`user:${userId}`);
      io.emit('users:online', Array.from(onlineUsers.keys()));
      console.log(`👤 User ${userId} joined`);
    });

    // Join a chat room
    socket.on('chat:join', (chatId) => {
      socket.join(`chat:${chatId}`);
      console.log(`💬 Socket ${socket.id} joined chat ${chatId}`);
    });

    // Leave a chat room
    socket.on('chat:leave', (chatId) => {
      socket.leave(`chat:${chatId}`);
    });

    // Send a chat message
    socket.on('chat:message', (data) => {
      // data: { chatId, message, senderId, senderName }
      io.to(`chat:${data.chatId}`).emit('chat:message', {
        ...data,
        timestamp: new Date().toISOString(),
      });
    });

    // Typing indicator
    socket.on('chat:typing', (data) => {
      // data: { chatId, userId, userName, isTyping }
      socket.to(`chat:${data.chatId}`).emit('chat:typing', data);
    });

    // Ticket status update notification
    socket.on('ticket:update', (data) => {
      // data: { ticketId, status, assignedTo }
      if (data.assignedTo && onlineUsers.has(data.assignedTo)) {
        io.to(`user:${data.assignedTo}`).emit('ticket:update', data);
      }
      io.emit('ticket:status_changed', data);
    });

    // Notification
    socket.on('notification:send', (data) => {
      // data: { userId, message, type }
      if (data.userId && onlineUsers.has(data.userId)) {
        io.to(`user:${data.userId}`).emit('notification:new', data);
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          onlineUsers.delete(userId);
          break;
        }
      }
      io.emit('users:online', Array.from(onlineUsers.keys()));
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = socketHandler;
