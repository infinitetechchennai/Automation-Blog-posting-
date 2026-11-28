const fs = require('fs');
const mongoose = require('mongoose');

console.log('Starting full design removal...');

// 1. UPDATE aiService.js
let ai = fs.readFileSync('server/services/aiService.js', 'utf8');

// Replace H2 with clean H2 (no inline style)
ai = ai.replace(
  /return `<h2\$\{attrs\} id="\$\{sectionId\}" style="[^"]*">\$\{text\}<\/h2>`;/g,
  'return `<h2${attrs} id="${sectionId}">${text}</h2>`;'
);

// Replace Table with clean WordPress table block
ai = ai.replace(
  /let styledBody = tableBody[\s\S]*?return `\\n<div style="overflow-x: auto; margin: 24px 0;">\s*<table style="width: 100%; border-collapse: collapse; background: #ffffff;">\s*\$\{styledBody\}\s*<\/table>\s*<\/div>\\n`;/g,
  'return `<figure class="wp-block-table"><table>${tableBody}</table></figure>`;'
);

// Clean external link formatting (no inline style)
ai = ai.replace(
  /return `<a class="external-link" href="\$\{href\}" rel="nofollow noopener noreferrer" target="_blank" style="[^"]*">\$\{cleanText\} ↗️<\/a>`;/g,
  'return `<a class="external-link" href="${href}" rel="nofollow noopener noreferrer" target="_blank">${cleanText} ↗️</a>`;'
);

// Clean internal link formatting (no inline style)
ai = ai.replace(
  /return `<a href="\$\{href\}" style="[^"]*">\$\{cleanText\}<\/a>`;/g,
  'return `<a href="${href}">${cleanText}</a>`;'
);

// Clean paragraph internal link injection (no inline style)
ai = ai.replace(
  /return `<p style="font-family: 'Inter'[^\"]*">\$\{pContent\} Explore our specialized <a href="\$\{linkObj\.url\}" style="[^"]*">\$\{linkObj\.text\}<\/a> to accelerate technical deployment\.<\/p>`;/g,
  'return `<p>${pContent} Explore our specialized <a href="${linkObj.url}">${linkObj.text}</a> to accelerate technical deployment.</p>`;'
);

// Clean paragraph external link injection (no inline style)
ai = ai.replace(
  /return `<p>\$\{pContent\} Systems compliance adheres to the <a class="external-link" href="\$\{ext\.url\}" rel="nofollow noopener noreferrer" target="_blank" style="[^"]*">\$\{ext\.text\} ↗️<\/a>\.<\/p>`;/g,
  'return `<p>${pContent} Systems compliance adheres to the <a class="external-link" href="${ext.url}" rel="nofollow noopener noreferrer" target="_blank">${ext.text} ↗️</a>.</p>`;'
);

// Remove fontHeader / infinitetech-theme-override / wp-article-inter-regular
const sectionKRegex = /\/\/ K\. Clean Inter Regular Typography[\s\S]*?html = fontHeader \+ '\\n' \+ html \+ '\\n' \+ fontFooter;\s*\}/;
if (sectionKRegex.test(ai)) {
  ai = ai.replace(sectionKRegex, `// K. Pure Clean Content - Zero Injected Styles or Wrappers
  html = html
    .replace(/<link[^>]*googleapis\\.com\\/css2\\?family=Inter[^>]*>/gi, '')
    .replace(/<style[^>]*class=["']infinitetech-theme-override["'][^>]*>[\\s\\S]*?<\\/style>/gi, '')
    .replace(/<style[^>]*>[\\s\\S]*?<\\/style>/gi, '')
    .replace(/<div class=["']wp-article-inter-regular["'][^>]*>/gi, '')
    .replace(/<\\/div>\\s*$/gi, '')
    .trim();`);
  console.log('Cleaned Section K in aiService.js');
}

// Remove featuredImageUrl assignment
ai = ai.replace(
  /featuredImageUrl: article\.featuredImageUrl \|\| getDomainHeroImage\(kwLower\)/g,
  'featuredImageUrl: null'
);

// Disable hero image upload in fetchAndUploadImage
const fetchImgRegex = /async function fetchAndUploadImage\(\{ searchQuery, pexelsApiKey, site, keyword \}\) \{[\s\S]*?return \{ featuredMediaId: null, featuredImageUrl: directUrl \};[\s\S]*?\n\}/;
if (fetchImgRegex.test(ai)) {
  ai = ai.replace(fetchImgRegex, `async function fetchAndUploadImage({ searchQuery, pexelsApiKey, site, keyword }) {
  // Never upload or attach featured media so WordPress Elementor does not render any hero background image
  return { featuredMediaId: null, featuredImageUrl: null };
}`);
  console.log('Disabled hero image upload in aiService.js');
}

fs.writeFileSync('server/services/aiService.js', ai, 'utf8');
console.log('aiService.js saved.');

// 2. UPDATE wordpressService.js
let wp = fs.readFileSync('server/services/wordpressService.js', 'utf8');

// Replace Section in upsertScheduledPost that adds fontHeader
const wpFontRegex = /\/\/ Enforce Clean Inter Regular Typography[\s\S]*?cleanContent = fontHeader \+ '\\n' \+ cleanContent \+ '\\n<\/div>';\s*\}/;
if (wpFontRegex.test(wp)) {
  wp = wp.replace(wpFontRegex, `// Strip any remaining style tags or custom wrapper classes
  cleanContent = cleanContent
    .replace(/<link[^>]*googleapis\\.com\\/css2\\?family=Inter[^>]*>/gi, '')
    .replace(/<style[^>]*>[\\s\\S]*?<\\/style>/gi, '')
    .replace(/<div class=["']wp-article-inter-regular["'][^>]*>/gi, '')
    .replace(/<\\/div>\\s*$/gi, '')
    .trim();`);
  console.log('Cleaned font header in wordpressService.js');
}

// Ensure payload.featured_media = 0 so WordPress never shows hero background
wp = wp.replace(
  /\/\/ Only attach featured media if explicitly provided[\s\S]*?if \(postJob\.featuredMediaId\) \{\s*payload\.featured_media = postJob\.featuredMediaId;\s*\}/g,
  `// Explicitly set featured_media = 0 so WordPress Elementor never renders a hero background image
  payload.featured_media = 0;`
);

fs.writeFileSync('server/services/wordpressService.js', wp, 'utf8');
console.log('wordpressService.js saved.');

// 3. UPDATE jobRoutes.js
let jr = fs.readFileSync('server/routes/jobRoutes.js', 'utf8');
jr = jr.replace(
  /if \(contentResult\.imageSearchQuery && \(!job\.featuredImageUrl \|\| !job\.featuredMediaId\)\) \{[\s\S]*?job\.status = 'ready_to_schedule';/g,
  `job.featuredMediaId = null;
    job.featuredImageUrl = null;
    job.status = 'ready_to_schedule';`
);
fs.writeFileSync('server/routes/jobRoutes.js', jr, 'utf8');
console.log('jobRoutes.js saved.');

// 4. UPDATE test_seo_rules.js (Rule 16 checks clean article)
let seo = fs.readFileSync('server/scripts/test_seo_rules.js', 'utf8');
seo = seo.replace(
  /console\.log\('16\. Inter Regular Typography Scoped:'[\s\S]*?\);/g,
  `const isCleanContent = !job.htmlContent.includes('<style') && !job.htmlContent.includes('infinitetech-');
    console.log('16. Clean Standard Content (No Injected Design/Styles):', isCleanContent ? 'PASS [OK]' : 'FAIL');`
);
fs.writeFileSync('server/scripts/test_seo_rules.js', seo, 'utf8');
console.log('test_seo_rules.js saved.');

console.log('All files updated successfully.');
