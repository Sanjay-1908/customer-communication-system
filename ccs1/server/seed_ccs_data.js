require('dotenv').config();
const mongoose = require('mongoose');
const Customer = require('./models/customer.model');
const Ticket = require('./models/ticket.model');
const Chat = require('./models/chat.model');
const User = require('./models/user.model');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/customer-comm-system';

const seedData = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB. Finding agents...');

    const agents = await User.find({ role: 'agent' });
    let admin = await User.findOne({ role: 'admin' });
    if (!admin) admin = agents[0];
    const agent = agents[0] || admin;

    if (!agent) {
      console.log('No agents or admins found. Please register an admin first.');
      process.exit(1);
    }

    console.log('Creating CCS Customers...');
    const customers = await Customer.insertMany([
      { name: 'Alex Johnson', email: 'alex@techstartup.io', company: 'TechStartup Inc', phone: '555-0101', status: 'active', tags: ['vip', 'enterprise'] },
      { name: 'Maria Garcia', email: 'maria.g@globalcorp.com', company: 'GlobalCorp', phone: '555-0102', status: 'active', tags: ['retail'] },
      { name: 'Sam Smith', email: 'sam@localbusiness.net', company: 'Local Business LLC', phone: '555-0103', status: 'active', tags: ['new_client'] }
    ]);

    console.log('Creating CCS Tickets...');
    await Ticket.create({
      title: 'API Rate Limit Exceeded',
      description: 'Our application keeps hitting the API rate limit during peak hours. Can we increase our tier?',
      status: 'in_progress',
      priority: 'high',
      category: 'billing',
      customer: customers[0]._id,
      assignedTo: agent._id,
      createdBy: customers[0]._id, 
    });

    await Ticket.create({
      title: 'Login page throwing 500 error',
      description: 'Since the latest update, some of our retail users are unable to log in via the SSO integration.',
      status: 'open',
      priority: 'urgent',
      category: 'technical',
      customer: customers[1]._id,
      createdBy: customers[1]._id,
    });

    console.log('Creating CCS Chats...');
    await Chat.create({
      customer: customers[2]._id,
      assignedAgent: agent._id,
      status: 'active',
      subject: 'Question about onboarding',
      messages: [
        { sender: customers[2]._id, senderType: 'customer', content: 'Hi, I need help setting up the dashboard.' },
        { sender: agent._id, senderType: 'agent', content: 'Hello Sam! I would be happy to walk you through the setup process. Could you tell me what screen you are currently on?' }
      ],
      lastMessage: { content: 'Hello Sam! I would be happy to walk you through the setup process. Could you tell me what screen you are currently on?', timestamp: new Date() },
      unreadCount: 0
    });

    console.log('Database seeded successfully with CCS mock data!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
