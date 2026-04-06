const mongoose = require('mongoose');
const dns = require('dns');
const dotenv = require('dotenv');

dotenv.config();

// Set DNS to Google to bypass local ISP issues
dns.setServers(['8.8.8.8', '8.8.4.4']);

const testConnection = async () => {
  try {
    const uri = process.env.MONGODB_URI + '&authSource=admin';
    console.log('🔄 Attempting Atlas connection with Google DNS (8.8.8.8)...');
    console.log('URI:', uri.replace(/:([^@]+)@/, ':****@')); // Hide password
    
    await mongoose.connect(uri);
    console.log('✅ SUCCESS! Connected to MongoDB Atlas.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Connection still failed:', err.message);
    if (err.message.includes('ECONNREFUSED')) {
      console.log('\n💡 This confirms your local network/ISP cannot resolve the Atlas SRV records.');
    }
    process.exit(1);
  }
};

testConnection();
