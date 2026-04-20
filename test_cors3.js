const https = require('https');
const data = JSON.stringify({ email: 'admin@ccs.com', password: 'password123' });

const options = {
  hostname: 'ccs-backend-vfby.onrender.com',
  port: 443,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length,
    'Origin': 'https://ccs-frontend-sable.vercel.app/'
  }
};

const req = https.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
});
req.write(data);
req.end();
