const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const Customer = require('./models/customer.model.js');

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Connected DB');
    await Customer.deleteOne({ email: 'demo@customer.com' });
    
    const c = new Customer({
      name: 'Demo Customer',
      email: 'demo@customer.com',
      password: 'password123',
      company: 'Tech Innovators',
      phone: '123-456-7890',
      status: 'active'
    });
    
    await c.save();
    console.log('Customer seeded successfully!');
    process.exit(0);
  })
  .catch(console.error);
