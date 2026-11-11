const https = require('https');

async function reverseGeocode(lat, lon) {
  return new Promise((resolve, reject) => {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
    const req = https.get(url, { headers: { 'User-Agent': 'ROVIA-App/1.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json);
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
  });
}

reverseGeocode(6.3654, 2.4183)
  .then(res => {
    console.log('SUCCESS:');
    console.log('Display name:', res.display_name);
    console.log('Road:', res.address?.road);
    console.log('Suburb:', res.address?.suburb);
    console.log('City:', res.address?.city || res.address?.town || res.address?.municipality);
    console.log('Country:', res.address?.country);
  })
  .catch(err => console.error('Error:', err.message));
