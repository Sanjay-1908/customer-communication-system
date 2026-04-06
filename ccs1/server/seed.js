const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const dns = require('dns');

// Force DNS to Google (8.8.8.8) to resolve Atlas SRV records
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

dotenv.config();

const User = require('./models/user.model');
const Customer = require('./models/customer.model');
const Ticket = require('./models/ticket.model');
const Chat = require('./models/chat.model');
const Email = require('./models/email.model');

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('🌱 Connected to MongoDB for seeding...');

  // Drop the database to clear all data and indexes
  await mongoose.connection.db.dropDatabase();
  console.log('🗑️  Dropped database');

  // Users
  const users = await User.create([
    { name: 'Admin User', email: 'admin@ccs.com', password: 'password123', role: 'admin', department: 'Management' },
    { name: 'Alice Johnson', email: 'alice@ccs.com', password: 'password123', role: 'agent', department: 'Support' },
    { name: 'Bob Smith', email: 'bob@ccs.com', password: 'password123', role: 'agent', department: 'Technical' },
  ]);
  console.log(`✅ Created ${users.length} users`);

  // Customers
  const customers = await Customer.create([
    { name: 'Jane Doe', email: 'jane@acme.com', phone: '+1-555-0101', company: 'Acme Corp', status: 'active', assignedAgent: users[1]._id, tags: ['enterprise', 'vip'], totalTickets: 3, resolvedTickets: 2 },
    { name: 'John Mack', email: 'john@globex.com', phone: '+1-555-0202', company: 'Globex Inc', status: 'active', assignedAgent: users[2]._id, tags: ['startup'], totalTickets: 1, resolvedTickets: 0 },
    { name: 'Sara Lee', email: 'sara@initech.com', phone: '+1-555-0303', company: 'Initech', status: 'active', assignedAgent: users[1]._id, tags: ['smb'], totalTickets: 2, resolvedTickets: 2 },
    { name: 'Mike Brown', email: 'mike@umbrella.com', phone: '+1-555-0404', company: 'Umbrella Ltd', status: 'inactive', totalTickets: 0, resolvedTickets: 0 },
    { name: 'Emma Wilson', email: 'emma@wayne.com', phone: '+1-555-0505', company: 'Wayne Enterprises', status: 'active', assignedAgent: users[2]._id, tags: ['enterprise', 'priority'], totalTickets: 5, resolvedTickets: 4 },
  ]);
  console.log(`✅ Created ${customers.length} customers`);

  // Tickets
  const ticketData = [
    {
      title: 'Login page throws 500 error',
      description: 'Users are unable to log in. The login page returns a 500 internal server error after submitting credentials.',
      status: 'open',
      priority: 'urgent',
      category: 'bug',
      customer: customers[0]._id,
      assignedTo: users[2]._id,
      createdBy: users[0]._id,
      tags: ['auth', 'critical'],
    },
    {
      title: 'Request for bulk export feature',
      description: 'We need the ability to export all customer records to CSV in bulk for our quarterly reporting.',
      status: 'in_progress',
      priority: 'medium',
      category: 'feature_request',
      customer: customers[1]._id,
      assignedTo: users[1]._id,
      createdBy: users[1]._id,
      tags: ['export', 'reporting'],
    },
    {
      title: 'Invoice #4521 discrepancy',
      description: 'The invoice amount does not match our purchase order. There is a $200 overcharge.',
      status: 'waiting',
      priority: 'high',
      category: 'billing',
      customer: customers[2]._id,
      assignedTo: users[1]._id,
      createdBy: users[0]._id,
    },
    {
      title: 'Onboarding walkthrough not loading',
      description: 'New users report the onboarding walkthrough modal never appears after registration.',
      status: 'resolved',
      priority: 'low',
      category: 'bug',
      customer: customers[4]._id,
      assignedTo: users[2]._id,
      createdBy: users[2]._id,
      resolvedAt: new Date(Date.now() - 86400000),
    },
    {
      title: 'API rate limit too restrictive',
      description: 'Current API rate limit of 100 req/min is blocking our integration. Need it raised to 500.',
      status: 'open',
      priority: 'high',
      category: 'technical',
      customer: customers[4]._id,
      assignedTo: users[2]._id,
      createdBy: users[0]._id,
      tags: ['api', 'integration'],
    },
  ];
  const tickets = [];
  for (const td of ticketData) {
    tickets.push(await Ticket.create(td));
  }
  console.log(`✅ Created ${tickets.length} tickets`);

  // Chats
  await Chat.create([
    {
      customer: customers[0]._id,
      assignedAgent: users[1]._id,
      status: 'active',
      subject: 'Login issue follow-up',
      messages: [
        { sender: users[1]._id, senderType: 'agent', content: 'Hi Jane! I see you\'re having trouble logging in. Can you describe what happens?', type: 'text' },
        { sender: users[1]._id, senderType: 'customer', content: 'Yes, I enter my password and get a red error screen.', type: 'text' },
        { sender: users[1]._id, senderType: 'agent', content: 'Thanks for that info. Our team is actively working on a fix. ETA 2 hours.', type: 'text' },
      ],
      lastMessage: { content: 'Our team is actively working on a fix. ETA 2 hours.', timestamp: new Date() },
    },
    {
      customer: customers[4]._id,
      assignedAgent: users[2]._id,
      status: 'active',
      subject: 'API integration help',
      messages: [
        { sender: users[2]._id, senderType: 'agent', content: 'Hello Emma! How can I help you with the API today?', type: 'text' },
        { sender: users[2]._id, senderType: 'customer', content: 'We need to increase our rate limit for production.', type: 'text' },
      ],
      lastMessage: { content: 'We need to increase our rate limit for production.', timestamp: new Date() },
    },
  ]);
  console.log(`✅ Created 2 chats`);

  // Emails
  await Email.create([
    {
      from: process.env.EMAIL_USER || 'support@ccs.com',
      to: customers[0].email,
      subject: 'Re: Your ticket TKT-00001 - Login issue',
      body: 'Hi Jane, we have identified the root cause of the login issue and deployed a fix. Please try logging in again.',
      direction: 'outbound',
      status: 'sent',
      customer: customers[0]._id,
      sentBy: users[1]._id,
      ticket: tickets[0]._id,
      sentAt: new Date(),
    },
    {
      from: customers[1].email,
      to: process.env.EMAIL_USER || 'support@ccs.com',
      subject: 'Follow-up on bulk export feature',
      body: 'Hello, just checking in on the status of the bulk export feature request we submitted last week.',
      direction: 'inbound',
      status: 'received',
      customer: customers[1]._id,
      isRead: false,
    },
  ]);
  console.log(`✅ Created 2 emails`);

  console.log('\n🎉 Seed complete! Login credentials:');
  console.log('   Admin  → admin@ccs.com  / password123');
  console.log('   Agent  → alice@ccs.com  / password123');
  console.log('   Agent  → bob@ccs.com    / password123\n');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
