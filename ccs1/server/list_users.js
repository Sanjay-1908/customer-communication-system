require('dotenv').config();
const mongoose = require('mongoose');
const dns = require('dns');
const User = require('./models/user.model');

// Force DNS to Google
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const listUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const users = await User.find({}, 'name email role averageRating totalRatings');
    console.log('--- ALL USERS ---');
    console.log(JSON.stringify(users, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

listUsers();
