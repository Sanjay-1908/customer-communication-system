const mongoose = require('mongoose');
const Customer = require('./models/customer.model');
const Ticket = require('./models/ticket.model');
const User = require('./models/user.model');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/customer-comm-system')
  .then(async () => {
    const customers = await Customer.find();
    let agent = await User.findOne({ role: 'agent' });
    if (!agent) agent = await User.findOne({ role: 'admin' });

    for (let c of customers) {
      const tickets = await Ticket.find({ customer: c._id });
      const diff = c.totalTickets - tickets.length;
      
      if (diff > 0) {
        console.log(`Creating ${diff} missing tickets for ${c.name}`);
        for (let i = 0; i < diff; i++) {
          const isResolved = i < c.resolvedTickets;
          await Ticket.create({
            title: `Demo Ticket ${i + tickets.length + 1} for ${c.name}`,
            description: `This is an auto-generated ticket to match the expected customer total count. Customer submitted an inquiry regarding their account.`,
            status: isResolved ? 'resolved' : 'open',
            priority: 'medium',
            category: 'general',
            customer: c._id,
            assignedTo: c.assignedAgent || agent?._id,
            createdBy: c._id,
            resolvedAt: isResolved ? new Date() : null,
          });
        }
      } else if (diff < 0) {
         c.totalTickets = tickets.length;
         c.resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length;
         await c.save();
      }
    }
    console.log('Done aligning database tickets with customer records!');
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
