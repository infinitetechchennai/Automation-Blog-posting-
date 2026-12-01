const wordpressService = require('./wordpressService');

const IGNORED_CATEGORY_NAMES = new Set([
  'uncategorized',
  'temp',
  '! без рубрики',
  'general',
  'public'
]);

const DOMAIN_CATEGORY_RULES = [
  { pattern: /\b(ai chatbot|chatbot|chat bot|conversational ai)\b/i, category: 'AI Chatbots' },
  { pattern: /\b(voice ai|calling agent|ai call|call center|telephony)\b/i, category: 'Voice AI' },
  { pattern: /\b(ai consulting|ai strategy|ai advisory)\b/i, category: 'AI Consulting' },
  { pattern: /\b(machine learning|deep learning|neural network|mlops)\b/i, category: 'Machine Learning Services' },
  { pattern: /\b(ai automation|workflow automation|rpa|intelligent automation)\b/i, category: 'AI Automation' },
  { pattern: /\b(ai|artificial intelligence|llm|rag|fine-tuning|generative|gpt|agentic)\b/i, category: 'AI Services' },
  { pattern: /\b(custom software)\b/i, category: 'Custom Software Development' },
  { pattern: /\b(software development|software company|software firm|software engineering|software agency|saas)\b/i, category: 'Software Development' },
  { pattern: /\b(mobile app|android|ios|flutter|react native|app development)\b/i, category: 'Mobile App Development' },
  { pattern: /\b(cloud|aws|azure|gcp|devops|kubernetes|docker|serverless|migration)\b/i, category: 'Cloud & DevOps' },
  { pattern: /\b(crm|erp|salesforce|hubspot|zoho)\b/i, category: 'CRM & Enterprise Software' },
  { pattern: /\b(shopify|ecommerce|e-commerce|woocommerce|magento)\b/i, category: 'E-Commerce Development' },
  { pattern: /\b(cybersecurity|security|soc 2|iso 27001|penetration|zero trust)\b/i, category: 'Cybersecurity' },
  { pattern: /\b(digital marketing|seo|content marketing|social media)\b/i, category: 'Digital Marketing' },
  { pattern: /\b(web development|website|react|node\.?js|python|backend|frontend|api)\b/i, category: 'Web Development' }
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'with',
  'how', 'what', 'why', 'which', 'best', 'top', 'guide', 'complete',
  'vs', 'versus', 'services', 'company', 'companies', 'firms', 'agency', 'platform', 'platforms'
]);

function decodeName(name) {
  return String(name || '').replace(/&amp;/g, '&').trim();
}

function getPreferredCategoryName(keyword) {
  const kw = String(keyword || '').trim();
  for (const rule of DOMAIN_CATEGORY_RULES) {
    if (rule.pattern.test(kw)) {
      return rule.category;
    }
  }
  const words = kw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOP_WORDS.has(w));
  const picked = words.slice(0, 2);
  if (picked.length === 0) return 'Technology';
  return picked.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function findMatchingExistingCategory(categories, keyword, preferredName) {
  const validCats = (categories || []).filter(c => {
    const clean = decodeName(c.name).toLowerCase();
    return clean && !IGNORED_CATEGORY_NAMES.has(clean);
  });

  const prefLower = preferredName.toLowerCase();
  // 1. Exact match with preferred category name
  const exact = validCats.find(c => decodeName(c.name).toLowerCase() === prefLower);
  if (exact) return exact;

  // 2. Partial match: category name is contained in keyword or preferredName
  const kwLower = String(keyword || '').toLowerCase();
  const byContainment = validCats.find(c => {
    const catLower = decodeName(c.name).toLowerCase();
    return (
      catLower.length >= 2 &&
      catLower.length <= 35 &&
      (kwLower.includes(catLower) || prefLower.includes(catLower) || catLower.includes(prefLower))
    );
  });
  if (byContainment) return byContainment;

  return null;
}

/**
 * Resolves (matches existing or creates on WordPress) the best category for each keyword in a batch.
 * Returns a Map<string, number> mapping keyword -> WordPress category ID, and whether site.categories changed.
 */
async function resolveCategoriesForKeywords(site, keywords) {
  const keywordToCatId = new Map();
  if (!site) return { keywordToCatId, siteModified: false };

  let siteModified = false;
  const createdCache = new Map(); // preferredNameLower -> category object

  for (const kw of keywords) {
    const preferredName = getPreferredCategoryName(kw);
    const prefLower = preferredName.toLowerCase();

    // Check if already matched/created in this batch
    if (createdCache.has(prefLower)) {
      keywordToCatId.set(kw, createdCache.get(prefLower).id);
      continue;
    }

    // Try matching existing site categories
    const existing = findMatchingExistingCategory(site.categories, kw, preferredName);
    if (existing) {
      createdCache.set(prefLower, existing);
      keywordToCatId.set(kw, existing.id);
      continue;
    }

    // Create new category on WordPress
    try {
      const created = await wordpressService.createCategory(site, preferredName);
      if (created && created.id) {
        const alreadyInSite = (site.categories || []).some(c => c.id === created.id);
        if (!alreadyInSite) {
          site.categories.push(created);
          site.categories.sort((a, b) => a.name.localeCompare(b.name));
          siteModified = true;
        }
        createdCache.set(prefLower, created);
        keywordToCatId.set(kw, created.id);
      }
    } catch (err) {
      console.warn(`[CategoryMatcher] Could not auto-create category "${preferredName}" for "${kw}":`, err.message);
    }
  }

  if (siteModified) {
    await site.save();
  }

  return { keywordToCatId, siteModified };
}

module.exports = {
  getPreferredCategoryName,
  findMatchingExistingCategory,
  resolveCategoriesForKeywords
};
