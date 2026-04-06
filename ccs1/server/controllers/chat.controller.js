const Chat = require('../models/chat.model');
const User = require('../models/user.model');

// @desc    Get all chats
// @route   GET /api/chats
// @access  Private
const getChats = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (req.user.role === 'agent') {
      query.$or = [
        { assignedAgent: req.user._id },
        { assignedAgent: { $exists: false } },
        { assignedAgent: null }
      ];
    }
    if (req.user.role === 'customer') query.customer = req.user._id;

    const total = await Chat.countDocuments(query);
    const chats = await Chat.find(query)
      .populate('customer', 'name email avatar company')
      .populate('assignedAgent', 'name email avatar averageRating totalRatings')
      .sort('-updatedAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ chats, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single chat with messages
// @route   GET /api/chats/:id
// @access  Private
const getChat = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.id)
      .populate('customer', 'name email avatar company phone')
      .populate('assignedAgent', 'name email avatar averageRating totalRatings')
      .populate('messages.sender', 'name email avatar');

    if (!chat) return res.status(404).json({ error: 'Chat not found' });

    const chatObj = chat.toObject();
    for (let msg of chatObj.messages) {
      if (msg.sender && !msg.sender.name && msg.senderType === 'customer') {
        const currentCustomer = await Customer.findById(msg.sender._id || msg.sender);
        if (currentCustomer) {
          msg.sender = {
            _id: currentCustomer._id,
            name: currentCustomer.name,
            email: currentCustomer.email,
            avatar: currentCustomer.avatar,
            role: 'customer'
          };
        }
      }
    }

    res.json({ chat: chatObj });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new chat
// @route   POST /api/chats
// @access  Private
const createChat = async (req, res, next) => {
  try {
    const chatData = { ...req.body };
    if (req.user.role === 'customer') {
      chatData.customer = req.user._id;
      chatData.assignedAgent = undefined;
    } else {
      chatData.assignedAgent = req.user._id;
    }
    const chat = await Chat.create(chatData);
    await chat.populate('customer', 'name email avatar');
    res.status(201).json({ message: 'Chat started', chat });
  } catch (error) {
    next(error);
  }
};

// @desc    Send message in chat
// @route   POST /api/chats/:id/messages
// @access  Private
const sendMessage = async (req, res, next) => {
  try {
    const { content, type = 'text', fileUrl } = req.body;
    const message = {
      sender: req.user._id,
      senderType: req.user.role === 'customer' ? 'customer' : 'agent',
      content,
      type,
      fileUrl,
    };

    const chat = await Chat.findByIdAndUpdate(
      req.params.id,
      {
        $push: { messages: message },
        lastMessage: { content, timestamp: new Date() },
      },
      { new: true }
    ).populate('messages.sender', 'name email avatar');

    if (!chat) return res.status(404).json({ error: 'Chat not found' });

    const chatObj = chat.toObject();
    const lastMessage = chatObj.messages[chatObj.messages.length - 1];

    // Manual population for customer sender if needed
    if (lastMessage.sender && !lastMessage.sender.name && lastMessage.senderType === 'customer') {
      const currentCustomer = await Customer.findById(lastMessage.sender._id || lastMessage.sender);
      if (currentCustomer) {
        lastMessage.sender = {
          _id: currentCustomer._id,
          name: currentCustomer.name,
          email: currentCustomer.email,
          avatar: currentCustomer.avatar,
          role: 'customer'
        };
      }
    }

    // Emit to socket room
    req.app.get('io').to(`chat:${req.params.id}`).emit('chat:message', {
      chatId: req.params.id,
      message: lastMessage,
    });

    res.json({ message: 'Message sent', chat: chatObj });
  } catch (error) {
    next(error);
  }
};

// @desc    Update chat status
// @route   PUT /api/chats/:id
// @access  Private
const updateChat = async (req, res, next) => {
  try {
    const chat = await Chat.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('customer', 'name email avatar')
      .populate('assignedAgent', 'name email avatar averageRating totalRatings');

    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    
    // Emit to socket room
    req.app.get('io').to(`chat:${req.params.id}`).emit('chat:updated', chat);
    
    res.json({ message: 'Chat updated', chat });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a chat
// @route   DELETE /api/chats/:id
// @access  Private
const deleteChat = async (req, res, next) => {
  try {
    const chat = await Chat.findByIdAndDelete(req.params.id);
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    
    // Emit to socket room so both parties see the deletion
    req.app.get('io').to(`chat:${req.params.id}`).emit('chat:deleted', { 
      chatId: req.params.id,
      deletedBy: req.user._id
    });
    
    res.json({ message: 'Chat deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a message
// @route   DELETE /api/chats/:id/messages/:messageId
// @access  Private
const deleteMessage = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return res.status(404).json({ error: 'Chat not found' });

    const message = chat.messages.id(req.params.messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    // Authorization: only author or admin can delete
    if (message.sender.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not authorized to delete this message' });
    }

    chat.messages.pull(req.params.messageId);
    await chat.save();
    
    // Emit to socket room
    req.app.get('io').to(`chat:${req.params.id}`).emit('chat:messageDeleted', { 
      chatId: req.params.id,
      messageId: req.params.messageId 
    });
    
    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add feedback to a chat
// @route   POST /api/chats/:id/feedback
// @access  Private (Customer)
const addFeedback = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    let chat = await Chat.findById(req.params.id);

    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    if (chat.feedback && chat.feedback.rating) {
      return res.status(400).json({ error: 'Feedback already submitted' });
    }

    chat.feedback = { rating, comment, createdAt: new Date() };
    await chat.save();

    // Update agent's overall rating
    if (chat.assignedAgent) {
      const agent = await User.findById(chat.assignedAgent);
      if (agent) {
        const currentTotal = Number(agent.totalRatings) || 0;
        const currentAvg = Number(agent.averageRating) || 0;
        const numericRating = Number(rating) || 0;
        
        agent.totalRatings = currentTotal + 1;
        agent.averageRating = ((currentAvg * currentTotal) + numericRating) / agent.totalRatings;
        
        await agent.save({ validateBeforeSave: false });
      }
    }

    await chat.populate('customer', 'name email avatar');
    await chat.populate('assignedAgent', 'name email avatar');

    req.app.get('io').to(`chat:${req.params.id}`).emit('chat:updated', chat);
    
    res.json({ message: 'Feedback submitted successfully', chat });
  } catch (error) {
    next(error);
  }
};

module.exports = { getChats, getChat, createChat, sendMessage, updateChat, deleteChat, deleteMessage, addFeedback };
