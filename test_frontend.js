const https = require('https');

https.get('https://ccs-frontend-sable.vercel.app/', (res) => {
  let html = '';
  res.on('data', (chunk) => { html += chunk; });
  res.on('end', () => {
    const match = html.match(/\/assets\/index-[a-zA-Z0-9_-]+\.js/);
    if (match) {
      const jsUrl = 'https://ccs-frontend-sable.vercel.app' + match[0];
      https.get(jsUrl, (res) => {
        let js = '';
        res.on('data', (chunk) => { js += chunk; });
        res.on('end', () => {
          // Look for either the backend Render URL or localhost
          const renderMatches = js.match(/https:\/\/[a-zA-Z0-9_-]+\.onrender\.com/g);
          const localhostMatches = js.match(/http:\/\/localhost:5000/g);
          console.log('Render API URLs found:', renderMatches ? [...new Set(renderMatches)] : 'None');
          console.log('Localhost APIs found:', localhostMatches ? [...new Set(localhostMatches)] : 'None');
        });
      });
    } else {
      console.log('Could not find index.js in HTML');
    }
  });
}).on('error', (e) => {
  console.error(e);
});
