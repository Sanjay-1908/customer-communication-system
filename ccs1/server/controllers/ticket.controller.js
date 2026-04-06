const Ticket = require('../models/ticket.model');
const Customer = require('../models/customer.model');

// @desc    Get all tickets
// @route   GET /api/tickets
// @access  Private
const getTickets = async (req, res, next) => {
  try {
    const { status, priority, category, assignedTo, page = 1, limit = 20, sort = '-createdAt' } = req.query;

    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;
    if (assignedTo) query.assignedTo = assignedTo;

    // Agents can only see their own tickets unless admin
    if (req.user.role === 'agent') {
      query.assignedTo = req.user._id;
    }
    
    // Customers can only see tickets they own
    if (req.user.role === 'customer') {
      query.customer = req.user._id;
    }

    const total = await Ticket.countDocuments(query);
    const tickets = await Ticket.find(query)
      .populate('customer', 'name email avatar company')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      tickets,
      pagination: { total, page: Number(page), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single ticket
// @route   GET /api/tickets/:id
// @access  Private
const getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('customer', 'name email avatar company phone')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('comments.author', 'name email avatar role');

    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    // Manual population for authors (to support Customers as authors)
    const ticketObj = ticket.toObject();
    for (let i = 0; i < ticket.comments.length; i++) {
      const comment = ticketObj.comments[i];
      const rawAuthorId = ticket.comments[i].author; // This is the original ObjectId if not populated correctly
      
      if (!comment.author || !comment.author.name) {
        // Try finding in Customer collection
        const authorId = comment.author?._id || rawAuthorId;
        const currentCustomer = await Customer.findById(authorId);
        if (currentCustomer) {
          comment.author = {
            _id: currentCustomer._id,
            name: currentCustomer.name,
            email: currentCustomer.email,
            avatar: currentCustomer.avatar,
            role: 'customer'
          };
        }
      }
    }

    res.json({ ticket: ticketObj });
  } catch (error) {
    next(error);
  }
};

// @desc    Create ticket
// @route   POST /api/tickets
// @access  Private
const createTicket = async (req, res, next) => {
  try {
    const ticketData = { ...req.body };
    ticketData.createdBy = req.user._id;
    if (req.user.role === 'customer') {
      ticketData.customer = req.user._id;
    }


    const ticket = await Ticket.create(ticketData);

    // Update customer ticket count if customer exists
    if (ticketData.customer) {
      await Customer.findByIdAndUpdate(ticketData.customer, {
        $inc: { totalTickets: 1 },
        lastContact: new Date(),
      });
    }

    // Emit socket event
    req.app.get('io').emit('ticket:new', ticket);

    await ticket.populate('customer', 'name email');
    await ticket.populate('createdBy', 'name email');

    res.status(201).json({ message: 'Ticket created successfully', ticket });
  } catch (error) {
    next(error);
  }
};

// @desc    Update ticket
// @route   PUT /api/tickets/:id
// @access  Private
const updateTicket = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.status === 'resolved') updates.resolvedAt = new Date();
    if (updates.status === 'closed') updates.closedAt = new Date();

    const ticket = await Ticket.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('customer', 'name email avatar company')
      .populate('assignedTo', 'name email avatar');

    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    req.app.get('io').emit('ticket:updated', ticket);

    res.json({ message: 'Ticket updated successfully', ticket });
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment to ticket
// @route   POST /api/tickets/:id/comments
// @access  Private
const addComment = async (req, res, next) => {
  try {
    const { content, isInternal } = req.body;
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { $push: { comments: { author: req.user._id, content, isInternal } } },
      { new: true }
    ).populate('comments.author', 'name email avatar role');

    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    // Manual population for authors (to support Customers as authors)
    const ticketObj = ticket.toObject();
    for (let i = 0; i < ticket.comments.length; i++) {
      const comment = ticketObj.comments[i];
      const rawAuthorId = ticket.comments[i].author;
      
      if (!comment.author || !comment.author.name) {
        const authorId = comment.author?._id || rawAuthorId;
        const currentCustomer = await Customer.findById(authorId);
        if (currentCustomer) {
          comment.author = {
            _id: currentCustomer._id,
            name: currentCustomer.name,
            email: currentCustomer.email,
            avatar: currentCustomer.avatar,
            role: 'customer'
          };
        }
      }
    }

    // Emit socket event for comment addition
    req.app.get('io').emit('ticket:updated', ticketObj);

    res.json({ message: 'Comment added', ticket: ticketObj });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete ticket
// @route   DELETE /api/tickets/:id
// @access  Private (Admin)
const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByIdAndDelete(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
    res.json({ message: 'Ticket deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a comment
// @route   DELETE /api/tickets/:id/comments/:commentId
// @access  Private
const deleteComment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    const comment = ticket.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    // Authorization: only author or admin can delete
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not authorized to delete this comment' });
    }

    ticket.comments.pull(req.params.commentId);
    await ticket.save();

    // Emit socket event
    req.app.get('io').emit('ticket:commentDeleted', {
      ticketId: req.params.id,
      commentId: req.params.commentId
    });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getTickets, getTicket, createTicket, updateTicket, addComment, deleteTicket, deleteComment };
