const User = require('../models/user.model');
const { sendEmail } = require('../services/email.service');

// @desc    Get all users
// @route   GET /api/users
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({ isActive: true }).sort('name');
    res.json({ users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user profile
// @route   PUT /api/users/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, department, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, department, avatar },
      { new: true, runValidators: true }
    );
    res.json({ message: 'Profile updated', user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user (admin)
// @route   PUT /api/users/:id
const updateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User updated', user });
  } catch (error) {
    next(error);
  }
};

// @desc    Deactivate user (admin)
// @route   DELETE /api/users/:id
const deactivateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    res.json({ message: 'User deactivated' });
  } catch (error) {
    next(error);
  }
};

// @desc    Invite/Create user
// @route   POST /api/users/invite
const inviteUser = async (req, res, next) => {
  try {
    const { email, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'User already exists' });

    const name = email.split('@')[0];
    const user = await User.create({
      name,
      email,
      password: 'TempPassword123!',
      role: role || 'agent'
    });
    
    try {
      await sendEmail({
        to: email,
        subject: 'You have been invited to ConnectX!',
        html: `<h2>Welcome to ConnectX, ${name}!</h2><p>You have been invited to join the support team as a <strong>${role}</strong>. Your temporary password is: <strong>TempPassword123!</strong></p><p>Please log in and update your password immediately.</p>`,
        text: `Welcome to ConnectX! You have been invited as a ${role}. Your temporary password is: TempPassword123!`
      });
    } catch (e) {
      console.warn('Failed to send invite email:', e.message);
    }

    res.status(201).json({ message: 'User invited securely', user });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUser, updateProfile, updateUser, deactivateUser, inviteUser };
