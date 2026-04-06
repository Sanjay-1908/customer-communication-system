const Customer = require('../models/customer.model');
const Ticket = require('../models/ticket.model');
const Chat = require('../models/chat.model');

// @desc    Get all customers (with search, filter, pagination)
// @route   GET /api/customers
// @access  Private
const getCustomers = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 20, sort = '-createdAt' } = req.query;

    const query = {};
    if (search) {
      query.$text = { $search: search };
    }
    if (status) query.status = status;

    const total = await Customer.countDocuments(query);
    const customers = await Customer.find(query)
      .populate('assignedAgent', 'name email avatar')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      customers,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
        limit: Number(limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single customer
// @route   GET /api/customers/:id
// @access  Private
const getCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id).populate('assignedAgent', 'name email avatar');
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    
    // Fetch associated tickets and chats
    const tickets = await Ticket.find({ customer: req.params.id }).sort('-createdAt');
    const chats = await Chat.find({ customer: req.params.id }).sort('-createdAt');

    res.json({ customer, tickets, chats });
  } catch (error) {
    next(error);
  }
};

// @desc    Create customer
// @route   POST /api/customers
// @access  Private
const createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json({ message: 'Customer created successfully', customer });
  } catch (error) {
    next(error);
  }
};

// @desc    Update customer
// @route   PUT /api/customers/:id
// @access  Private
const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('assignedAgent', 'name email avatar');

    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    res.json({ message: 'Customer updated successfully', customer });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete customer
// @route   DELETE /api/customers/:id
// @access  Private (Admin)
const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer };
