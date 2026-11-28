const fs = require('fs');

console.log('--- INTEGRATING POLLINATIONS AI ---');

// 1. UPDATE aiService.js
let ai = fs.readFileSync('server/services/aiService.js', 'utf8');

// Ensure imageService imports getPollinationsImageUrl and downloadPollinationsImageBuffer
ai = ai.replace(
  /const \{ getDomainHeroImage \} = require\('\.\/imageService'\);/g,
  `const { getDomainHeroImage, getPollinationsImageUrl, downloadPollinationsImageBuffer } = require('./imageService');`
);

// Update fetchAndUploadImage in aiService.js
const oldFetchImage = /async function fetchAndUploadImage\(\{ searchQuery, pexelsApiKey, site, keyword \}\) \{[\s\S]*?return \{ featuredMediaId: null, featuredImageUrl: null \};\s*\}/;

const newFetchImage = `async function fetchAndUploadImage({ searchQuery, pexelsApiKey, site, keyword, title }) {
  const targetKw = keyword || searchQuery;
  const directUrl = getPollinationsImageUrl(targetKw);

  try {
    const { buffer } = await downloadPollinationsImageBuffer(targetKw);
    const cleanFilename = targetKw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.jpg';
    const altText = (title || targetKw) + ' - Enterprise Architecture';

    if (site && site.wpUrl && site.username && site.encryptedAppPassword) {
      try {
        const uploadResult = await wordpressService.uploadFeaturedImage(
          site,
          buffer,
          cleanFilename,
          'image/jpeg',
          altText
        );
        return {
          featuredMediaId: uploadResult.id,
          featuredImageUrl: uploadResult.source_url
        };
      } catch (wpErr) {
        console.warn('[AI Service] WordPress media upload skipped:', wpErr.message);
      }
    }

    return { featuredMediaId: null, featuredImageUrl: directUrl };
  } catch (err) {
    console.warn('[AI Service] Pollinations AI image generation skipped:', err.message);
    return { featuredMediaId: null, featuredImageUrl: directUrl };
  }
}`;

if (oldFetchImage.test(ai)) {
  ai = ai.replace(oldFetchImage, newFetchImage);
  console.log('Updated fetchAndUploadImage with Pollinations AI.');
} else {
  console.log('Warning: oldFetchImage pattern not matched directly in aiService.js');
}

// In applyEditorialStyling, inject the clean Gutenberg figure image block
const oldReturnObj = /return \{\s*\.\.\.article,\s*title,\s*slug: article\.slug \|\| kwLower\.replace\([^)]*\)\.replace\([^)]*\),\s*metaDescription: desc,\s*featuredImageUrl: null,\s*htmlContent: html\s*\};/;

const newReturnObj = `const pollImageUrl = article.featuredImageUrl || getPollinationsImageUrl(kwLower);

  // Embed clean Gutenberg figure image block at the top of article body if not present
  if (!html.includes('<figure class="wp-block-image') && !html.includes('<img ')) {
    const figureBlock = '<figure class="wp-block-image size-large"><img fetchpriority="high" decoding="async" src="' + pollImageUrl + '" alt="' + title + '" class="wp-image-pollinations" /></figure>\\n\\n';
    if (html.includes('<h2')) {
      html = html.replace('<h2', figureBlock + '<h2');
    } else {
      html = figureBlock + html;
    }
  }

  return {
    ...article,
    title,
    slug: article.slug || kwLower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    metaDescription: desc,
    featuredImageUrl: pollImageUrl,
    htmlContent: html
  };`;

if (oldReturnObj.test(ai)) {
  ai = ai.replace(oldReturnObj, newReturnObj);
  console.log('Injected Gutenberg figure block with Pollinations AI image.');
} else {
  console.log('Warning: oldReturnObj pattern not matched in aiService.js');
}

fs.writeFileSync('server/services/aiService.js', ai, 'utf8');

// 2. UPDATE jobRoutes.js
let jr = fs.readFileSync('server/routes/jobRoutes.js', 'utf8');

const oldJobImgSection = /job\.featuredMediaId = null;\s*job\.featuredImageUrl = null;/;
const newJobImgSection = `// Generate & upload Pollinations AI image
    try {
      const siteObj = await Site.findById(job.siteId);
      const imgRes = await fetchAndUploadImage({
        keyword: job.keyword,
        title: job.title,
        site: siteObj
      });
      if (imgRes.featuredMediaId) job.featuredMediaId = imgRes.featuredMediaId;
      if (imgRes.featuredImageUrl) {
        job.featuredImageUrl = imgRes.featuredImageUrl;
        // Point the in-body figure image to the uploaded WordPress media URL
        job.htmlContent = job.htmlContent.replace(
          /src="https:\\/\\/image\\.pollinations\\.ai\\/[^"]*"/gi,
          'src="' + imgRes.featuredImageUrl + '"'
        );
      }
    } catch (e) {
      console.warn('[Job Runner] Pollinations image step skipped:', e.message);
    }`;

if (oldJobImgSection.test(jr)) {
  jr = jr.replace(oldJobImgSection, newJobImgSection);
  console.log('Updated jobRoutes.js with Pollinations AI upload.');
} else {
  console.log('Warning: oldJobImgSection not matched in jobRoutes.js');
}

fs.writeFileSync('server/routes/jobRoutes.js', jr, 'utf8');

// 3. UPDATE wordpressService.js to allow featured_media when provided
let wp = fs.readFileSync('server/services/wordpressService.js', 'utf8');
wp = wp.replace(
  /payload\.featured_media = 0;/g,
  `payload.featured_media = postJob.featuredMediaId || 0;`
);
fs.writeFileSync('server/services/wordpressService.js', wp, 'utf8');
console.log('wordpressService.js updated to attach featured_media.');

console.log('--- POLLINATIONS AI INTEGRATION COMPLETE ---');
