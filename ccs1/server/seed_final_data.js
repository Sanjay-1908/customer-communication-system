require('dotenv').config();
const mongoose = require('mongoose');
const dns = require('dns');
const Customer = require('./models/customer.model');
const Ticket = require('./models/ticket.model');
const Chat = require('./models/chat.model');
const User = require('./models/user.model');

// Force DNS to Google (8.8.8.8) to resolve Atlas SRV records
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const MONGO_URI = process.env.MONGODB_URI;

const seedFinalData = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB Atlas.');

    // 1. Find an agent to assign data to
    let agent = await User.findOne({ role: 'agent' });
    let admin = await User.findOne({ role: 'admin' });
    const primaryAgent = agent || admin;

    if (!primaryAgent) {
      console.error('No agent or admin found to assign data to. Please create a user first.');
      process.exit(1);
    }

    console.log(`Assigning data to Agent: ${primaryAgent.name} (${primaryAgent.email})`);

    // 2. Create Realistic Customers
    console.log('Creating Realistic Customers...');
    const customers = await Customer.insertMany([
      { 
        name: 'Alice Johnson', 
        email: 'alice.enterprise@techcorp.com', 
        company: 'TechCorp International', 
        phone: '+1-202-555-0101', 
        status: 'active', 
        tags: ['vip', 'enterprise', 'SLA-Gold'] 
      },
      { 
        name: 'Bob Miller', 
        email: 'bob@miller-logistics.com', 
        company: 'Miller Logistics LLC', 
        phone: '+1-415-555-0102', 
        status: 'active', 
        tags: ['small-business', 'billing-concern'] 
      },
      { 
        name: 'Sarah Chen', 
        email: 'sarah.dev@github.io', 
        company: 'Freelance Architect', 
        phone: '+1-650-555-0103', 
        status: 'active', 
        tags: ['developer', 'api-user'] 
      }
    ]);

    // 3. Create Threaded Tickets
    console.log('Creating Threaded Tickets...');
    
    // Ticket 1: SSO Integration (Alice)
    const ticket1 = await Ticket.create({
      title: 'Azure AD SSO Integration Timeout',
      description: 'Our enterprise login portal is throwing timeout errors during the SAML handshake. We need this resolved for our 500+ users.',
      status: 'in_progress',
      priority: 'urgent',
      category: 'technical',
      customer: customers[0]._id,
      assignedTo: primaryAgent._id,
      createdBy: customers[0]._id,
      comments: [
        { author: customers[0]._id, content: "Initial report: Users are getting stuck at the redirect page.", isInternal: false },
        { author: primaryAgent._id, content: "Checked the logs. It seems the certificate thumbprint is mismatched. Sending you the updated public key.", isInternal: false },
        { author: customers[0]._id, content: "Thanks! I'll update our Azure tenant and let you know if it fixes the issue.", isInternal: false }
      ]
    });

    // Ticket 2: Billing Inquiry (Bob)
    await Ticket.create({
      title: 'Annual Subscription Renewal Billing Error',
      description: 'I was accidentally charged twice for the annual renewal. Please issue a refund for the second transaction.',
      status: 'open',
      priority: 'high',
      category: 'billing',
      customer: customers[1]._id,
      assignedTo: primaryAgent._id,
      createdBy: customers[1]._id,
      comments: [
        { author: customers[1]._id, content: "Attaching the invoice copy for reference. Please check.", isInternal: false }
      ]
    });

    // Ticket 3: API Feature Request (Sarah)
    await Ticket.create({
      title: 'Support for Webhook Retries in API v3',
      description: 'We need an automated retry mechanism for failed webhooks to ensure our system remains in sync.',
      status: 'resolved',
      priority: 'medium',
      category: 'feature_request',
      customer: customers[2]._id,
      assignedTo: primaryAgent._id,
      createdBy: customers[2]._id,
      resolvedAt: new Date(),
      comments: [
        { author: customers[2]._id, content: "Proposed retry interval: 5m, 1h, 24h.", isInternal: false },
        { author: primaryAgent._id, content: "Great suggestion Sarah! Our dev team has added this to the Q3 roadmap and marked this ticket as resolved.", isInternal: false }
      ]
    });

    // 4. Create Closed Chats with High Ratings
    console.log('Creating Chats with Feedback...');
    
    // Chat 1: Sarah (5 stars)
    await Chat.create({
      customer: customers[2]._id,
      assignedAgent: primaryAgent._id,
      status: 'closed',
      subject: 'Quick question about API rate limits',
      messages: [
        { sender: customers[2]._id, senderType: 'customer', content: 'What is the limit for the free tier?' },
        { sender: primaryAgent._id, senderType: 'agent', content: 'It is 1000 requests per hour, Sarah!' },
        { sender: customers[2]._id, senderType: 'customer', content: 'Perfect, thanks for the quick response!' }
      ],
      feedback: {
        rating: 5,
        comment: "Excellent support! The agent was extremely fast and clarified my doubts in seconds.",
        createdAt: new Date()
      }
    });

    // Chat 2: Alice (5 stars)
    await Chat.create({
      customer: customers[0]._id,
      assignedAgent: primaryAgent._id,
      status: 'resolved',
      subject: 'Urgent: Password Reset help',
      messages: [
        { sender: customers[0]._id, senderType: 'customer', content: 'I cant find the reset link in my inbox.' },
        { sender: primaryAgent._id, senderType: 'agent', content: 'I have manually reset your password and sent a temporary one to your secondary email.' },
        { sender: customers[0]._id, senderType: 'customer', content: 'Got it! Thank you so much.' }
      ],
      feedback: {
        rating: 5,
        comment: "Always a pleasure working with the TechCorp support team. Super efficient!",
        createdAt: new Date()
      }
    });

    // Chat 3: Bob (4 stars)
    await Chat.create({
      customer: customers[1]._id,
      assignedAgent: primaryAgent._id,
      status: 'closed',
      subject: 'Inquiry about invoice #2024-001',
      messages: [
        { sender: customers[1]._id, senderType: 'customer', content: 'Where can I download the old invoices?' },
        { sender: primaryAgent._id, senderType: 'agent', content: 'You can go to Settings > Billing > History to download all past invoices as PDF.' }
      ],
      feedback: {
        rating: 4,
        comment: "Found it! Clear instructions, but the UI was initially a bit hard to navigate.",
        createdAt: new Date()
      }
    });

    // 5. Calculate and Update Agent Performance
    console.log('Updating Agent Ratings...');
    const allFeedback = [5, 5, 4];
    const avgRating = allFeedback.reduce((a, b) => a + b, 0) / allFeedback.length;
    
    await User.findByIdAndUpdate(primaryAgent._id, {
      averageRating: avgRating,
      totalRatings: allFeedback.length
    });

    console.log('---------------------------------------------------------');
    console.log('DB SEEDED SUCCESSFULLY!');
    console.log(`Agent Profile: ${primaryAgent.name} now has an average of ${avgRating.toFixed(2)} based on ${allFeedback.length} ratings.`);
    console.log('---------------------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedFinalData();
