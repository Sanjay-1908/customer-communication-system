const https = require('https');
https.get('https://ccs-backend-vfby.onrender.com/api/health', (res) => {
  console.log('Status:', res.statusCode);
  let data = '';
  res.on('data', (c) => data += c);
  res.on('end', () => console.log('Body:', data));
}).on('error', (e) => console.log('Error:', e.message));
