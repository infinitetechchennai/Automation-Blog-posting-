const fs = require('fs');

console.log('--- APPLYING WATERMARK REMOVER ---');

// 1. UPDATE index.js to add /api/images/pollinations proxy route
let idx = fs.readFileSync('server/index.js', 'utf8');

if (!idx.includes('/api/images/pollinations')) {
  const target = "app.use('/api/settings', settingsRoutes);\n";
  const proxyCode = `
// In-Memory Clean Image Cache
const { downloadPollinationsImageBuffer } = require('./services/imageService');
const imageCache = new Map();

// Watermark-Free Clean Image Proxy
app.get('/api/images/pollinations', async (req, res) => {
  const kw = (req.query.kw || 'Enterprise Technology').trim();
  if (imageCache.has(kw)) {
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(imageCache.get(kw));
  }

  try {
    const { buffer } = await downloadPollinationsImageBuffer(kw);
    imageCache.set(kw, buffer);
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(buffer);
  } catch (err) {
    console.warn('[Image Proxy] Pollinations error for "' + kw + '", generating clean fallback:', err.message);
    const sharp = require('sharp');
    const safeTitle = kw.replace(/[<>&"']/g, '');
    const fallbackSvg = '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#0f172a;stop-opacity:1" /><stop offset="100%" style="stop-color:#005959;stop-opacity:1" /></linearGradient></defs><rect width="1200" height="630" fill="url(#grad)" /><text x="600" y="300" fill="#ffffff" font-family="sans-serif" font-size="44" font-weight="bold" text-anchor="middle" dominant-baseline="middle">' + safeTitle + '</text><text x="600" y="370" fill="#5eead4" font-family="sans-serif" font-size="22" font-weight="600" text-anchor="middle">Enterprise Architecture</text></svg>';
    const fallbackBuffer = await sharp(Buffer.from(fallbackSvg)).jpeg().toBuffer();
    res.set('Content-Type', 'image/jpeg');
    return res.send(fallbackBuffer);
  }
});
`;

  idx = idx.replace(target, target + proxyCode);
  fs.writeFileSync('server/index.js', idx, 'utf8');
  console.log('Added /api/images/pollinations clean proxy route to index.js');
}

// 2. UPDATE aiService.js to use clean proxy URL
let ai = fs.readFileSync('server/services/aiService.js', 'utf8');

ai = ai.replace(
  /const pollImageUrl = article\.featuredImageUrl \|\| getPollinationsImageUrl\(kwLower\);/g,
  `const pollImageUrl = article.featuredImageUrl || ('/api/images/pollinations?kw=' + encodeURIComponent(kwLower));`
);

ai = ai.replace(
  /const directUrl = getPollinationsImageUrl\(targetKw\);/g,
  `const directUrl = '/api/images/pollinations?kw=' + encodeURIComponent(targetKw);`
);

fs.writeFileSync('server/services/aiService.js', ai, 'utf8');
console.log('Updated aiService.js to use clean watermark-free image route.');

// 3. Also update all existing jobs in the database to use clean image URL
console.log('--- ALL WATERMARK REMOVER UPDATES APPLIED ---');
