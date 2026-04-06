require('dotenv').config();
const mongoose = require('mongoose');
const dns = require('dns');
const Customer = require('./models/customer.model');
const Ticket = require('./models/ticket.model');
const Chat = require('./models/chat.model');
const User = require('./models/user.model');

// Force DNS to Google
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const MONGO_URI = process.env.MONGODB_URI;

const seedMultiAgentData = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB Atlas.');

    // 1. Find Admin and Bob (Agent)
    const admin = await User.findOne({ role: 'admin' });
    const bob = await User.findOne({ email: 'bob@ccs.com' });

    if (!admin || !bob) {
      console.error('Admin or Bob (Agent) not found. Please ensure they exist first.');
      process.exit(1);
    }

    console.log(`Populating data for Admin: ${admin.name} and Agent: ${bob.name}`);

    // 2. Find existing customers
    const aliceCust = await Customer.findOne({ email: 'alice.enterprise@techcorp.com' });
    const bobCust = await Customer.findOne({ email: 'bob@miller-logistics.com' });

    if (!aliceCust || !bobCust) {
      console.error('Customers Alice or Bob Miller not found. Please run seed_final_data.js first.');
      process.exit(1);
    }

    // 3. Create Admin Data (Escalations and High-Value Support)
    console.log('Creating Admin Data...');
    
    // Escalated Ticket for Admin
    await Ticket.create({
      title: 'CRITICAL: Security Breach Incident Inquiry',
      description: 'We detected unusual login activity from unauthorized regions. Need a full forensic audit report for our compliance board.',
      status: 'in_progress',
      priority: 'urgent',
      category: 'technical',
      customer: aliceCust._id,
      assignedTo: admin._id,
      createdBy: aliceCust._id,
      comments: [
        { author: aliceCust._id, content: "Requesting an immediate lockdown of affected sub-accounts.", isInternal: false },
        { author: admin._id, content: "Confirmed. I am personally overseeing the security investigation. All sub-accounts are now sequestered.", isInternal: false }
      ]
    });

    // 2 Five-star chats for Admin
    await Chat.create({
      customer: aliceCust._id,
      assignedAgent: admin._id,
      status: 'closed',
      subject: 'Contract Renewal Discussion',
      messages: [
        { sender: aliceCust._id, senderType: 'customer', content: 'What are the terms for the new Enterprise SLA?' },
        { sender: admin._id, senderType: 'agent', content: 'I have attached the new SLA draft. It includes 24/7 dedicated support.' }
      ],
      feedback: {
        rating: 5,
        comment: "Excellent handling of our high-level corporate needs. The admin was very professional.",
        createdAt: new Date()
      }
    });

    await Chat.create({
      customer: bobCust._id,
      assignedAgent: admin._id,
      status: 'resolved',
      subject: 'Escalated Billing Dispute',
      messages: [
        { sender: bobCust._id, senderType: 'customer', content: 'The previous agent couldnt resolve my charge issue.' },
        { sender: admin._id, senderType: 'agent', content: 'I have personally authorized the refund. You should see it within 3 business days.' }
      ],
      feedback: {
        rating: 5,
        comment: "Finally, someone who understands the complexity! Superb support from the admin.",
        createdAt: new Date()
      }
    });

    // Update Admin Rating
    await User.findByIdAndUpdate(admin._id, { averageRating: 5.0, totalRatings: 2 });

    // 4. Create Bob (Agent) Data (Technical and General Support)
    console.log('Creating Bob (Agent) Data...');
    
    // Ticket for Bob
    await Ticket.create({
      title: 'Mobile App Sync Failing on Android',
      description: 'The dashboard widgets are not updating on Android 14. Clearing cache does not help.',
      status: 'open',
      priority: 'medium',
      category: 'technical',
      customer: bobCust._id,
      assignedTo: bob._id,
      createdBy: bobCust._id,
      comments: [
        { author: bobCust._id, content: "Attached screenshot showing the sync error.", isInternal: false }
      ]
    });

    // 2 Chats for Bob with total 4.5 average
    await Chat.create({
      customer: bobCust._id,
      assignedAgent: bob._id,
      status: 'closed',
      subject: 'Help with mobile notifications',
      messages: [
        { sender: bobCust._id, senderType: 'customer', content: 'How do I enable push alerts?' },
        { sender: bob._id, senderType: 'agent', content: 'Go to Settings > Notifications and toggle the push switch.' }
      ],
      feedback: {
        rating: 5,
        comment: "Very helpful and clear instructions.",
        createdAt: new Date()
      }
    });

    await Chat.create({
      customer: aliceCust._id,
      assignedAgent: bob._id,
      status: 'closed',
      subject: 'Searching for old reports',
      messages: [
        { sender: aliceCust._id, senderType: 'customer', content: 'Wheres the report section?' },
        { sender: bob._id, senderType: 'agent', content: 'Its on the sidebar under Analytics.' }
      ],
      feedback: {
        rating: 4,
        comment: "Prompt response!",
        createdAt: new Date()
      }
    });

    // Update Bob (Agent) Rating
    await User.findByIdAndUpdate(bob._id, { averageRating: 4.5, totalRatings: 2 });

    console.log('---------------------------------------------------------');
    console.log('MULTI-AGENT SEEDING COMPLETED!');
    console.log('Admin: 5.0 Rating (2 Reviews)');
    console.log('Bob Smith (Agent): 4.5 Rating (2 Reviews)');
    console.log('---------------------------------------------------------');

    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedMultiAgentData();
