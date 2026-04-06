const mongoose = require('mongoose');
const Ticket = require('./models/ticket.model');
const Customer = require('./models/customer.model');

require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/customer-comm-system')
  .then(async () => {
    const jane = await Customer.findOne({ name: 'Jane Doe' });
    if (!jane) {
      console.log('Jane Doe not found');
      process.exit(0);
    }
    console.log('Jane ID:', jane._id);
    console.log('Jane totalTickets:', jane.totalTickets);

    const tickets = await Ticket.find({ customer: jane._id });
    console.log(`Found ${tickets.length} tickets for Jane.`);
    if (tickets.length > 0) {
      console.log('First ticket ID:', tickets[0]._id);
    }

    const allTickets = await Ticket.find();
    console.log(`Total tickets in DB: ${allTickets.length}`);
    if (allTickets.length > 0) {
      console.log('Customer of first ticket:', allTickets[0].customer);
    }

    process.exit(0);
  });
