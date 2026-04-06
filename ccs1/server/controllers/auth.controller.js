const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const Customer = require('../models/customer.model');

const generateToken = (id, type = 'user') => {
  return jwt.sign({ id, type }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// @desc    Register new user or customer
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, department } = req.body;

    if (role === 'customer') {
      const existingCustomer = await Customer.findOne({ email });
      if (existingCustomer) {
        return res.status(400).json({ error: 'Email already registered' });
      }
      const customer = await Customer.create({ name, email, password, status: 'active' });
      const token = generateToken(customer._id, 'customer');
      return res.status(201).json({
        message: 'Registration successful',
        token,
        user: { ...customer.toObject(), role: 'customer' },
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const user = await User.create({ name, email, password, role, department });
    const token = generateToken(user._id, 'user');

    res.status(201).json({
      message: 'Registration successful',
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user or customer
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    let user = await User.findOne({ email }).select('+password');
    let type = 'user';

    if (!user) {
      user = await Customer.findOne({ email }).select('+password');
      type = 'customer';
    }

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (type === 'user' && !user.isActive) {
      return res.status(403).json({ error: 'Account deactivated. Contact admin.' });
    }
    if (type === 'customer' && user.status !== 'active') {
      return res.status(403).json({ error: 'Account not active' });
    }

    if (type === 'user' && email === 'agent@ccs.com' && user.role !== 'agent') {
      user.role = 'agent';
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id, type);
    
    let returnUser = user.toObject();
    if (type === 'customer') returnUser.role = 'customer';

    res.json({
      message: 'Login successful',
      token,
      user: returnUser,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  res.json({ user: req.user });
};

// @desc    Update current user profile
// @route   PUT /api/auth/me
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, department, company, phone } = req.body;
    let updatedUser;

    if (req.user.role === 'customer') {
      updatedUser = await Customer.findByIdAndUpdate(
        req.user._id,
        { name, email, company, phone },
        { new: true, runValidators: true }
      );
    } else {
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { name, email, department },
        { new: true, runValidators: true }
      );
    }

    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    let returnUser = updatedUser.toObject();
    if (req.user.role === 'customer') returnUser.role = 'customer';

    res.json({ message: 'Profile updated successfully', user: returnUser });
  } catch (error) {
    next(error);
  }
};

// @desc    Update password
// @route   PUT /api/auth/password
// @access  Private
const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    let user = await User.findById(req.user._id).select('+password');

    if (!user) {
      user = await Customer.findById(req.user._id).select('+password');
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot password (direct update for demo)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    
    // Check in User model
    let user = await User.findOne({ email });
    let isCustomer = false;

    // If not found in User, check in Customer model
    if (!user) {
      user = await Customer.findOne({ email });
      isCustomer = true;
    }

    if (!user) {
      return res.status(404).json({ error: 'Account not found with this email' });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, updateProfile, updatePassword, forgotPassword };

