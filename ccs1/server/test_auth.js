const mongoose = require('mongoose');
const dns = require('dns');

// Force DNS to Google (8.8.8.8) to resolve Atlas SRV records
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const run = async () => {
  try {
    const uri = "mongodb+srv://cluster0.wcac1gj.mongodb.net/customer_communication?retryWrites=true&w=majority";
    await mongoose.connect(uri, {
      user: 'sanjay19',
      pass: 'sanjay@190804',
      authSource: 'admin'
    });
    console.log("✅ SUCCESS with explicit auth object!");
    process.exit(0);
  } catch(e) {
    console.error("❌ FAILED:", e.message);
    process.exit(1);
  }
}
run();
