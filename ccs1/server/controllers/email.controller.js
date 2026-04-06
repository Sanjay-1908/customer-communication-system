const Email = require('../models/email.model');
const { sendEmail: mailServiceSend } = require('../services/email.service');

// @desc    Get all emails
// @route   GET /api/emails
const getEmails = async (req, res, next) => {
  try {
    const { direction, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (direction) query.direction = direction;
    if (status) query.status = status;

    const total = await Email.countDocuments(query);
    const emails = await Email.find(query)
      .populate('customer', 'name email avatar')
      .populate('sentBy', 'name email')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ emails, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single email
// @route   GET /api/emails/:id
const getEmail = async (req, res, next) => {
  try {
    const email = await Email.findById(req.params.id)
      .populate('customer', 'name email avatar')
      .populate('sentBy', 'name email');
    if (!email) return res.status(404).json({ error: 'Email not found' });
    res.json({ email });
  } catch (error) {
    next(error);
  }
};

// @desc    Send email
// @route   POST /api/emails/send
const sendEmail = async (req, res, next) => {
  try {
    const { to, subject, body, htmlBody, cc, customer, ticket } = req.body;

    const emailRecord = await mailServiceSend({
      to,
      subject,
      text: body,
      html: htmlBody || body,
      fromName: req.user.name,
      userId: req.user._id,
    });
    
    if (customer) emailRecord.customer = customer;
    if (ticket) emailRecord.ticket = ticket;
    if (cc) emailRecord.cc = cc;
    await emailRecord.save();
    
    res.json({ message: 'Email sent successfully', email: emailRecord });
  } catch (error) {
    next(error);
  }
};

// @desc    Save draft
// @route   POST /api/emails/draft
const saveDraft = async (req, res, next) => {
  try {
    const email = await Email.create({
      ...req.body,
      from: process.env.EMAIL_USER,
      status: 'draft',
      direction: 'outbound',
      sentBy: req.user._id,
    });
    res.status(201).json({ message: 'Draft saved', email });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete email
// @route   DELETE /api/emails/:id
const deleteEmail = async (req, res, next) => {
  try {
    const email = await Email.findByIdAndDelete(req.params.id);
    if (!email) return res.status(404).json({ error: 'Email not found' });
    res.json({ message: 'Email deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getEmails, getEmail, sendEmail, saveDraft, deleteEmail };
