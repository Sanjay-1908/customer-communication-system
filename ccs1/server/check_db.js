const mongoose = require('mongoose');
const Ticket = require('./models/ticket.model');
const Customer = require('./models/customer.model');

require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/customer-comm-system')
  .then(async () => {
    const customer = await Customer.findOne();
    console.log('Customer ID:', customer._id);
    console.log('Customer total tickets:', customer.totalTickets);

    const ticketWithCustomer = await Ticket.findOne({ customer: customer._id });
    console.log('Ticket matching that customer via ObjectId:', ticketWithCustomer ? 'Found' : 'Not found');

    const anyTicket = await Ticket.findOne();
    console.log('Any Ticket customer field type:', typeof anyTicket?.customer);
    console.log('Any Ticket customer field value:', anyTicket?.customer);

    process.exit(0);
  });
