const https = require('https');
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5YzU1N2FlYjRhNTY0Zjg1MTU4OWUzNyIsInR5cGUiOiJ1c2VyIiwiaWF0IjoxNzc1NjY3MDUwLCJleHAiOjE3NzYyNzE4NTB9.n5S70Y9-vLwTzWeYn377qJ-38s0bFzX6f4r4oowj0C0';

const options = {
  hostname: 'ccs-backend-vfby.onrender.com',
  port: 443,
  path: '/api/chats',
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`
  }
};

https.get(options, (res) => {
  let body = '';
  res.on('data', (d) => body += d);
  res.on('end', () => console.log('Chats:', body.substring(0, 1000)));
});
