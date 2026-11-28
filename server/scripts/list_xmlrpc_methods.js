const axios = require('axios');
const mongoose = require('mongoose');
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function listMethods() {
  await mongoose.connect(process.env.MONGO_URI);
  const Site = mongoose.model('Site', new mongoose.Schema({}, { strict: false }));
  const site = await Site.findOne({ name: 'infinitetechai' });
  const wpUrl = site.wpUrl.replace(/\/+$/, '');

  const xmlBody = `<?xml version="1.0"?>
<methodCall>
  <methodName>system.listMethods</methodName>
  <params></params>
</methodCall>`;

  const res = await axios.post(`${wpUrl}/xmlrpc.php`, xmlBody, {
    headers: { 'Content-Type': 'text/xml' }
  });
  
  const matches = [...res.data.matchAll(/<value><string>([^<]+)<\/string><\/value>/g)].map(m => m[1]);
  console.log('Available XML-RPC methods:', matches);

  await mongoose.disconnect();
}

listMethods().catch(console.error);
