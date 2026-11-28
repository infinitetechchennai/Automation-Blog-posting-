const fs = require('fs');

const generatorFn = `function generateAttractiveSeoTitle(keyword, index = 0) {
  const kw = (keyword || '').trim();
  const kwLower = kw.toLowerCase();
  const kwTitle = kw.replace(/\\b\\w/g, l => l.toUpperCase());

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
`;

// 1. In aiService.js: place right after imports
let ai = fs.readFileSync('server/services/aiService.js', 'utf8');
if (!ai.includes('function generateAttractiveSeoTitle(')) {
  const marker = "const { getDomainHeroImage } = require('./imageService');\n";
  ai = ai.replace(marker, marker + '\n' + generatorFn + '\n');
  fs.writeFileSync('server/services/aiService.js', ai, 'utf8');
  console.log('Placed generateAttractiveSeoTitle right after imports in aiService.js');
}

// 2. In wordpressService.js: place right after imports
let wp = fs.readFileSync('server/services/wordpressService.js', 'utf8');
if (!wp.includes('function generateAttractiveSeoTitle(')) {
  const marker = "const { getDomainHeroImage } = require('./imageService');\n";
  wp = wp.replace(marker, marker + '\n' + generatorFn + '\n');
  fs.writeFileSync('server/services/wordpressService.js', wp, 'utf8');
  console.log('Placed generateAttractiveSeoTitle right after imports in wordpressService.js');
}

console.log('Verification done.');
