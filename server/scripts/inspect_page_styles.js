const axios = require('axios');

async function inspectStyles() {
  const res = await axios.get('https://infinitetechai.com/ai-website-development/');
  const html = res.data;
  const styleRegex = /<style[^>]*id=['"]([^'"]+)['"][^>]*>/gi;
  let m;
  const ids = [];
  while ((m = styleRegex.exec(html)) !== null) {
    ids.push(m[1]);
  }
  console.log('Style block IDs on page:', ids);
}

inspectStyles().catch(console.error);
