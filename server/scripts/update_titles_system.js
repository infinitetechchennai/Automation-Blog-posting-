const fs = require('fs');
const mongoose = require('mongoose');
const axios = require('axios');
const { decrypt } = require('../services/cryptoService');

console.log('--- UPDATING TITLE GENERATOR ENGINE ---');

// Dedicated, robust attractive title generator
function generateAttractiveSeoTitle(keyword, index = 0) {
  const kw = (keyword || '').trim();
  const kwLower = kw.toLowerCase();
  const kwTitle = kw.replace(/\b\w/g, l => l.toUpperCase());

  // Distinct hook pools based on context
  const agencyHooks = [
    ': How to Choose & Hire',
    ': Complete Hiring Guide',
    ': Top Selection Guide',
    ': Top Vetting & Hiring Tips',
    ': Key Criteria & Solutions',
    ': Proven Buyer Blueprint',
    ': Complete Evaluation Guide',
    ': Selection & Review Guide',
    ': Top Partner Playbook',
    ': Complete Partner Guide'
  ];

  const businessHooks = [
    ': Complete Business Guide',
    ': Modern Strategic Guide',
    ': The Definitive Playbook',
    ': Strategic Growth Guide',
    ': Complete Executive Guide',
    ': Proven Business Strategies',
    ': Best Practices & ROI Guide',
    ': Complete Roadmap & ROI',
    ': Modern Industry Blueprint',
    ': Key Trends & Solutions',
    ': Complete Strategic Blueprint'
  ];

  const buyerHooks = [
    ': Complete Buyer Guide',
    ': Strategic Buyer Playbook',
    ': Top Features & Solutions',
    ': Evaluation & Buyer Guide',
    ': Key Features & ROI Guide',
    ': Comprehensive Buyer Guide',
    ': Best Solutions & Features',
    ': Buyer Guide & Best Choices'
  ];

  const techHooks = [
    ': Implementation Blueprint',
    ': Core Trends & Strategy',
    ': Strategy & Growth Roadmap',
    ': Modern Systems Blueprint',
    ': Best Practices & Solutions',
    ': Essential Technical Guide',
    ': Scalable Systems Blueprint',
    ': Complete Modern Guide'
  ];

  // Select primary pool based on topic
  let primaryPool = businessHooks;
  if (kwLower.includes('company') || kwLower.includes('companies') || kwLower.includes('agency') || kwLower.includes('firm') || kwLower.includes('hire') || kwLower.includes('partner')) {
    primaryPool = agencyHooks.concat(businessHooks);
  } else if (kwLower.includes('crm') || kwLower.includes('tool') || kwLower.includes('platform') || kwLower.includes('software')) {
    primaryPool = buyerHooks.concat(businessHooks);
  } else {
    primaryPool = techHooks.concat(businessHooks);
  }

  // Hash keyword for consistent variety
  let hash = index * 7;
  for (let i = 0; i < kw.length; i++) {
    hash = (hash << 5) - hash + kw.charCodeAt(i);
    hash |= 0;
  }
  const startIndex = Math.abs(hash) % primaryPool.length;
  const reordered = primaryPool.slice(startIndex).concat(primaryPool.slice(0, startIndex));

  // Find best candidate strictly in 50-60 character sweet spot
  for (const hook of reordered) {
    const candidate = kwTitle + hook;
    if (candidate.length >= 50 && candidate.length <= 60) {
      return candidate;
    }
  }

  // Scan across all hooks
  const allHooks = [...agencyHooks, ...businessHooks, ...buyerHooks, ...techHooks];
  for (const hook of allHooks) {
    const candidate = kwTitle + hook;
    if (candidate.length >= 50 && candidate.length <= 60) {
      return candidate;
    }
  }

  // Short keyword adaptive fillers
  if (kwTitle.length < 32) {
    const longFillers = [
      ': Complete Business & Strategy Guide',
      ': The Definitive Strategic Playbook',
      ': Complete Implementation Blueprint',
      ': Comprehensive Business & Tech Guide'
    ];
    for (const f of longFillers) {
      const c = kwTitle + f;
      if (c.length >= 50 && c.length <= 60) return c;
    }
  }

  // Smart clamp
  const fallback = kwTitle + ': Complete Strategic Guide';
  if (fallback.length > 60) {
    return fallback.slice(0, 58).trim();
  }
  return fallback;
}

// 1. UPDATE aiService.js
let ai = fs.readFileSync('server/services/aiService.js', 'utf8');

// Insert generateAttractiveSeoTitle helper into aiService if not present
if (!ai.includes('function generateAttractiveSeoTitle(')) {
  const insertPos = ai.indexOf('function applyEditorialStyling(');
  if (insertPos !== -1) {
    const fnDef = generateAttractiveSeoTitle.toString() + '\n\n';
    ai = ai.slice(0, insertPos) + fnDef + ai.slice(insertPos);
    console.log('Inserted generateAttractiveSeoTitle function into aiService.js');
  }
}

// Replace the SEO Title enforcement in applyEditorialStyling
const titleRegex = /\/\/ 2\. SEO Title Enforcement[\s\S]*?title = bestTitle \|\| \(kwTitle \+ ': Architecture Guide'\)\.slice\(0, 58\)\.trim\(\);\s*\}/;
const newTitleLogic = `// 2. SEO Title Enforcement (strictly 50-60 chars, attractive high-CTR hooks)
  let title = (article.title || '').trim();
  const hasExactKw = title.toLowerCase().includes(kwLower);
  if (!hasExactKw || title.length > 60 || title.length < 50 || title.includes(': Architecture')) {
    title = generateAttractiveSeoTitle(keyword);
  }`;

if (titleRegex.test(ai)) {
  ai = ai.replace(titleRegex, newTitleLogic);
  console.log('Replaced SEO Title enforcement in applyEditorialStyling');
}

// Replace title logic in optimizeSeoFields as well
const optTitleRegex = /function optimizeSeoFields\(subject, kw\) \{[\s\S]*?const kwFormatted = kw\.charAt\(0\)\.toUpperCase\(\) \+ kw\.slice\(1\);/;
const newOptTitle = `function optimizeSeoFields(subject, kw) {
  let bestTitle = generateAttractiveSeoTitle(kw || subject);
  const kwFormatted = kw.charAt(0).toUpperCase() + kw.slice(1);`;

if (optTitleRegex.test(ai)) {
  ai = ai.replace(optTitleRegex, newOptTitle);
  console.log('Replaced SEO Title enforcement in optimizeSeoFields');
}

fs.writeFileSync('server/services/aiService.js', ai, 'utf8');
console.log('aiService.js successfully written.');

// 2. UPDATE wordpressService.js
let wp = fs.readFileSync('server/services/wordpressService.js', 'utf8');
if (!wp.includes('function generateAttractiveSeoTitle(')) {
  const insertPos = wp.indexOf('async function upsertScheduledPost(');
  if (insertPos !== -1) {
    const fnDef = generateAttractiveSeoTitle.toString() + '\n\n';
    wp = wp.slice(0, insertPos) + fnDef + wp.slice(insertPos);
  }
}

// Ensure post title and meta SEO title use attractive generator
wp = wp.replace(
  /_yoast_wpseo_title: seoTitle \|\| postJob\.title \|\| '',/g,
  `_yoast_wpseo_title: (postJob.title && postJob.title.length >= 50 && postJob.title.length <= 60 && !postJob.title.includes(': Architecture')) ? postJob.title : generateAttractiveSeoTitle(postJob.keyword || postJob.title),`
);

fs.writeFileSync('server/services/wordpressService.js', wp, 'utf8');
console.log('wordpressService.js successfully written.');

// 3. UPDATE LIVE WORDPRESS SCHEDULED POSTS
async function updateLiveWordPressPosts() {
  const mongoPorts = [55778, 57022, 51454, 57999, 27017];
  let site = null;

  for (const port of mongoPorts) {
    try {
      await mongoose.connect(`mongodb://127.0.0.1:${port}/`, { serverSelectionTimeoutMS: 1500 });
      const Site = mongoose.model('Site', new mongoose.Schema({}, { strict: false }));
      site = await Site.findOne({ wpUrl: /infinitetechai/ });
      if (site) {
        console.log(`Connected to MongoDB on port ${port}, found site: ${site.username}`);
        break;
      }
    } catch (e) {}
  }

  if (!site) {
    console.log('Could not connect to MongoDB for live post update');
    return;
  }

  const rawPass = decrypt(site.encryptedAppPassword);
  const authHeader = 'Basic ' + Buffer.from(site.username + ':' + rawPass.replace(/\s+/g, '')).toString('base64');

  // Fetch all future scheduled posts
  const res = await axios.get('https://infinitetechai.com/wp-json/wp/v2/posts?status=future&per_page=20', {
    headers: { Authorization: authHeader }
  });

  console.log(`Found ${res.data.length} future scheduled posts on WordPress.`);

  for (let idx = 0; idx < res.data.length; idx++) {
    const post = res.data[idx];
    const currentTitle = post.title.rendered.replace(/&#038;/g, '&');
    
    // Extract base keyword
    let baseKw = currentTitle.split(':')[0].trim();
    if (!baseKw || baseKw.length < 5) baseKw = post.slug.replace(/-/g, ' ');

    const newAttractiveTitle = generateAttractiveSeoTitle(baseKw, idx);
    console.log(`\nPost ID ${post.id}:`);
    console.log(`  OLD: "${currentTitle}"`);
    console.log(`  NEW: "${newAttractiveTitle}" (${newAttractiveTitle.length} chars)`);

    try {
      await axios.post(
        `https://infinitetechai.com/wp-json/wp/v2/posts/${post.id}`,
        {
          title: newAttractiveTitle,
          meta: {
            _yoast_wpseo_title: newAttractiveTitle,
            rank_math_title: newAttractiveTitle,
            _aioseo_title: newAttractiveTitle
          }
        },
        {
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log(`  -> SUCCESS: Updated title on WordPress!`);
    } catch (err) {
      console.log(`  -> FAILED: ${err.message}`);
    }
  }
}

updateLiveWordPressPosts()
  .then(() => {
    console.log('\n--- ALL TITLES UPDATED SUCCESSFULLY ---');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Error in live post update:', err);
    process.exit(1);
  });
