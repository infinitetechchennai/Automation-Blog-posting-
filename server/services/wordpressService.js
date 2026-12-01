const axios = require('axios');
const { decrypt } = require('./cryptoService');
const { getDomainHeroImage } = require('./imageService');

function getAuthHeader(username, appPassword) {
  // Strip all whitespace from application password
  const cleanPassword = (appPassword || '').replace(/\s+/g, '');
  const token = Buffer.from(`${username}:${cleanPassword}`).toString('base64');
  return {
    Authorization: `Basic ${token}`,
    'X-HTTP-Authorization': `Basic ${token}`,
    'User-Agent': 'wp-autoflow/1.0'
  };
}

/**
 * Test credentials and sync categories from WordPress REST API
 */
async function testAndSyncSite(wpUrl, username, appPassword) {
  const normalizedUrl = wpUrl.replace(/\/+$/, '');
  const headers = getAuthHeader(username, appPassword);

  try {
    // 1. Verify user authentication
    const userRes = await axios.get(`${normalizedUrl}/wp-json/wp/v2/users/me?context=edit`, {
      headers,
      timeout: 15000
    });

    // 2. Fetch categories
    const categoriesRes = await axios.get(`${normalizedUrl}/wp-json/wp/v2/categories?per_page=100&_fields=id,name,slug`, {
      headers,
      timeout: 15000
    });

    const categories = categoriesRes.data.map(cat => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug
    }));

    return {
      success: true,
      user: {
        id: userRes.data.id,
        name: userRes.data.name,
        slug: userRes.data.slug
      },
      categories
    };
  } catch (error) {
    let message = error.message;
    if (error.response) {
      const code = error.response.data?.code;
      if (code === 'rest_not_logged_in' || error.response.status === 401) {
        message = 'Invalid Application Password or username. Note: Your normal WP login password will not work — you must generate a dedicated Application Password in WP Admin > Users > Profile > Application Passwords. If hosted on Hostinger/LiteSpeed, ensure .htaccess includes: RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]';
      } else {
        message = error.response.data?.message || `HTTP ${error.response.status}: ${error.response.statusText}`;
      }
    }
    throw new Error(`WordPress connection failed: ${message}`);
  }
}

/**
 * Upload binary image to WordPress Media Library and set alt text
 */
async function uploadFeaturedImage(site, imageBuffer, filename, mimeType, altText) {
  const normalizedUrl = site.wpUrl.replace(/\/+$/, '');
  const rawPassword = decrypt(site.encryptedAppPassword);
  const authHeaders = getAuthHeader(site.username, rawPassword);

  try {
    const uploadRes = await axios.post(
      `${normalizedUrl}/wp-json/wp/v2/media`,
      imageBuffer,
      {
        headers: {
          ...authHeaders,
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Type': mimeType || 'image/jpeg'
        },
        timeout: 30000
      }
    );

    const mediaId = uploadRes.data.id;
    const sourceUrl = uploadRes.data.source_url;

    // Update alt_text if provided
    if (altText && mediaId) {
      try {
        await axios.post(
          `${normalizedUrl}/wp-json/wp/v2/media/${mediaId}`,
          { alt_text: altText },
          {
            headers: {
              ...authHeaders,
              'Content-Type': 'application/json'
            },
            timeout: 15000
          }
        );
      } catch (altErr) {
        console.warn(`Could not update alt_text for media ${mediaId}:`, altErr.message);
      }
    }

    return {
      id: mediaId,
      source_url: sourceUrl
    };
  } catch (error) {
    let message = error.message;
    if (error.response) {
      message = error.response.data?.message || `HTTP ${error.response.status}: ${error.response.statusText}`;
    }
    throw new Error(`WordPress media upload failed: ${message}`);
  }
}

/**
 * Create or update a post on WordPress with status: future | publish | draft
 */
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

async function upsertScheduledPost(site, postJob, mode = 'future') {
  const normalizedUrl = site.wpUrl.replace(/\/+$/, '');
  const rawPassword = decrypt(site.encryptedAppPassword);
  const authHeaders = getAuthHeader(site.username, rawPassword);

  // Sanitize SEO Title to strictly 50-60 chars to keep Yoast SEO title bar GREEN
  let seoTitle = (postJob.title || postJob.keyword || '').trim();
  if (seoTitle.length > 60) {
    seoTitle = seoTitle.replace(/:\s*Modern Architecture,\s*Technical Evaluation\s*&\s*5,000-Word Guide/i, ': Enterprise Architecture Guide');
    seoTitle = seoTitle.replace(/\s*&\s*5,000-Word Guide/i, '');
    seoTitle = seoTitle.replace(/:\s*Modern Architecture.*$/i, ': Architecture Guide');
    if (seoTitle.length > 60) {
      seoTitle = seoTitle.slice(0, 57).trim() + '...';
    }
  }

  // Sanitize Meta Description to strictly 125-135 chars with keyword upfront to keep Yoast GREEN
  let seoDesc = (postJob.metaDescription || '').trim();
  const kw = (postJob.keyword || '').trim();
  const kwTitle = kw.replace(/\b\w/g, l => l.toUpperCase());
  const prefix = `${kwTitle} guide: `;

  if (!seoDesc || seoDesc.length > 138 || seoDesc.length < 120 || !seoDesc.toLowerCase().startsWith(kw.toLowerCase())) {
    const descVariants = [
      `${prefix}Benchmark enterprise solutions, audit latency budgets, compare TCO models, and master engineering trade-offs.`,
      `${prefix}Benchmark enterprise solutions, audit latency budgets, compare 5-year TCO, and master trade-offs.`,
      `${prefix}Benchmark enterprise solutions, audit latency budgets, compare TCO, and master trade-offs.`,
      `${prefix}Benchmark enterprise solutions, audit latency budgets, compare TCO, and review trade-offs.`,
      `${prefix}Benchmark enterprise solutions, audit latency budgets, and compare 5-year TCO models.`,
      `${prefix}Benchmark enterprise solutions, audit latency budgets, and compare 3-year TCO models.`,
      `${prefix}Benchmark enterprise solutions, audit latency budgets, and compare 3-year TCO.`,
      `${prefix}Benchmark enterprise solutions, audit system latency, and evaluate core trade-offs.`,
      `${prefix}Benchmark enterprise architecture, compare TCO models, and evaluate trade-offs.`,
      `${prefix}Benchmark architecture, audit latency budgets, and review engineering trade-offs.`,
      `${prefix}Benchmark enterprise solutions, audit latency, and evaluate key trade-offs.`,
      `${prefix}Benchmark enterprise solutions, audit latency budgets, and master engineering trade-offs.`,
      `${prefix}Explore system architecture, benchmark solutions, audit latency, and compare TCO models.`,
      `${prefix}Explore enterprise architecture, benchmark solutions, audit latency, and compare TCO.`,
      `${prefix}Explore enterprise solutions, audit latency budgets, compare TCO, and evaluate trade-offs.`,
      `${prefix}Explore architecture, benchmark solutions, audit latency budgets, and review trade-offs.`
    ];

    let best = '';
    for (const v of descVariants) {
      if (v.length >= 125 && v.length <= 135) {
        best = v;
        break;
      }
    }
    if (!best) {
      for (const v of descVariants) {
        if (v.length >= 125 && v.length <= 138) {
          best = v;
          break;
        }
      }
    }
    if (!best) {
      const targetTail = 'Benchmark solutions, audit latency budgets, compare TCO models, and evaluate engineering trade-offs across enterprise production stacks.';
      const available = 130 - prefix.length;
      let slicedTail = targetTail.slice(0, available).trim();
      const lastSpace = slicedTail.lastIndexOf(' ');
      if (lastSpace > 20) slicedTail = slicedTail.slice(0, lastSpace);
      best = prefix + slicedTail + '.';
    }
    seoDesc = best;
  }

  // Strip out any internal editorial metadata blockquotes so they NEVER appear on the live webpage
  let cleanContent = (postJob.htmlContent || '')
    .replace(/<blockquote[^>]*>[\s\S]*?(?:SEO Title|Meta Description|URL Slug)[\s\S]*?<\/blockquote>/gi, '')
    .replace(/<!--\s*PART\s*1:[\s\S]*?-->/gi, '')
    .trim();

  // Strip any remaining style tags or custom wrapper classes
  cleanContent = cleanContent
    .replace(/<link[^>]*googleapis\.com\/css2\?family=Inter[^>]*>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<div class=["']wp-article-inter-regular["'][^>]*>/gi, '')
    .replace(/<\/div>\s*$/gi, '')
    .trim();

  // 1. Resolve and ensure featured image is uploaded to WordPress media library
  let finalImageUrl = postJob.featuredImageUrl;
  if ((!postJob.featuredMediaId || !finalImageUrl || finalImageUrl.startsWith('/')) && postJob.keyword) {
    try {
      const { downloadPollinationsImageBuffer } = require('./imageService');
      const { buffer } = await downloadPollinationsImageBuffer(postJob.keyword);
      const cleanFilename = (postJob.keyword).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.jpg';
      const altText = (postJob.title || postJob.keyword) + ' - Enterprise Architecture';
      const uploadRes = await uploadFeaturedImage(site, buffer, cleanFilename, 'image/jpeg', altText);
      if (uploadRes && uploadRes.source_url) {
        finalImageUrl = uploadRes.source_url;
        postJob.featuredImageUrl = uploadRes.source_url;
        postJob.featuredMediaId = uploadRes.id;
        try { await postJob.save(); } catch (sErr) {}
      }
    } catch (uploadErr) {
      console.warn('[WP Service] Auto-upload image to WP media library failed:', uploadErr.message);
    }
  }

  // 2. Ensure the in-body image points to the real WordPress media URL (NOT the local /api/images proxy)
  if (finalImageUrl) {
    cleanContent = cleanContent.replace(
      /src=["'](?:\/api\/images\/pollinations[^"']*|https:\/\/image\.pollinations\.ai\/[^"']*)["']/gi,
      `src="${finalImageUrl}"`
    );
  }

  // 3. Guarantee that the image is embedded in the blog post body
  if (!cleanContent.includes('<img ') && finalImageUrl) {
    const figureBlock = `\n<figure class="wp-block-image size-large"><img fetchpriority="high" decoding="async" src="${finalImageUrl}" alt="${postJob.title || postJob.keyword}" class="wp-image-${postJob.featuredMediaId || 'featured'}" /></figure>\n\n`;
    if (cleanContent.includes('<h2')) {
      cleanContent = cleanContent.replace('<h2', figureBlock + '<h2');
    } else {
      cleanContent = figureBlock + cleanContent;
    }
  }

  // 4. Ensure CTA buttons and borders use InfiniteTech Teal (#008080) and bright white text
  cleanContent = cleanContent
    .replace(/#2563eb/gi, '#008080')
    .replace(/rgba\(\s*37\s*,\s*99\s*,\s*235/gi, 'rgba(0, 128, 128');

  cleanContent = cleanContent.replace(
    /(<a[^>]*background(?:-color)?:\s*(?:#008080|#2563eb)[^>]*>)([\s\S]*?)(<\/a>)/gi,
    (match, openTag, innerText, closeTag) => {
      let newOpenTag = openTag;
      if (!newOpenTag.includes('color: #ffffff !important')) {
        newOpenTag = newOpenTag.replace(/color:\s*[^;"]+;?/i, 'color: #ffffff !important;');
      }
      if (!innerText.includes('color: #ffffff !important')) {
        const cleanInner = innerText.replace(/<\/?span[^>]*>/gi, '').trim();
        return `${newOpenTag}<span style="color: #ffffff !important; text-decoration: none !important; font-weight: 700 !important;">${cleanInner}</span>${closeTag}`;
      }
      return match;
    }
  );

  // Also persist clean in-body image URL back to postJob
  postJob.htmlContent = cleanContent;
  try { await postJob.save(); } catch (sErr) {}

  const payload = {
    title: postJob.title || postJob.keyword,
    slug: postJob.slug || undefined,
    content: cleanContent,
    excerpt: seoDesc || postJob.metaDescription || '',
    status: mode,
    keyword: kw || '',
    meta: {
      _yoast_wpseo_focuskw: kw || '',
      _yoast_wpseo_metadesc: seoDesc || postJob.metaDescription || '',
      _yoast_wpseo_title: (postJob.title && postJob.title.length >= 50 && postJob.title.length <= 60 && !postJob.title.includes(': Architecture')) ? postJob.title : generateAttractiveSeoTitle(postJob.keyword || postJob.title),
      rank_math_focus_keyword: kw || '',
      rank_math_description: seoDesc || postJob.metaDescription || '',
      rank_math_title: seoTitle || postJob.title || '',
      _aioseo_title: seoTitle || postJob.title || '',
      _aioseo_description: seoDesc || postJob.metaDescription || '',
      _aioseo_keywords: kw || ''
    }
  };

  if (postJob.categoryId) {
    payload.categories = [postJob.categoryId];
  }

  // Explicitly set featured_media = 0 so WordPress Elementor never renders a hero background image
  payload.featured_media = postJob.featuredMediaId || 0;

  // Format date_gmt when mode is "future" or "publish"
  if (mode === 'future') {
    if (!postJob.scheduledAtUtc) {
      throw new Error('A scheduled date/time in UTC is required for future scheduling');
    }
    const utcDate = new Date(postJob.scheduledAtUtc);
    if (isNaN(utcDate.getTime())) {
      throw new Error('Invalid scheduledAtUtc date format');
    }
    // WordPress expects date_gmt in format: YYYY-MM-DDTHH:mm:ss
    payload.date_gmt = utcDate.toISOString().slice(0, 19);
    payload.status = 'future';
  } else if (mode === 'publish') {
    // CRITICAL: When publishing immediately (especially for a post previously scheduled in the future),
    // date_gmt MUST be explicitly set to the current GMT time. If omitted, WordPress retains the existing
    // future schedule date and automatically coerces status: "publish" back to status: "future" (Scheduled)!
    payload.date_gmt = new Date().toISOString().slice(0, 19);
    payload.status = 'publish';
  }

  try {
    let res;
    if (postJob.wpPostId) {
      // Update existing WordPress post
      res = await axios.post(
        `${normalizedUrl}/wp-json/wp/v2/posts/${postJob.wpPostId}`,
        payload,
        {
          headers: {
            ...authHeaders,
            'Content-Type': 'application/json'
          },
          timeout: 20000
        }
      );
    } else {
      // Create new WordPress post
      res = await axios.post(
        `${normalizedUrl}/wp-json/wp/v2/posts`,
        payload,
        {
          headers: {
            ...authHeaders,
            'Content-Type': 'application/json'
          },
          timeout: 20000
        }
      );
    }

    return {
      wpPostId: res.data.id,
      wpLiveUrl: res.data.link || res.data.guid?.rendered || `${normalizedUrl}/?p=${res.data.id}`,
      status: res.data.status
    };
  } catch (error) {
    let message = error.message;
    if (error.response) {
      message = error.response.data?.message || `HTTP ${error.response.status}: ${error.response.statusText}`;
    }
    throw new Error(`WordPress post sync failed: ${message}`);
  }
}

async function getPostStatus(site, wpPostId) {
  const normalizedUrl = site.wpUrl.replace(/\/+$/, '');
  const appPassword = decrypt(site.encryptedAppPassword);
  const authHeaders = getAuthHeader(site.username, appPassword);
  const res = await axios.get(
    `${normalizedUrl}/wp-json/wp/v2/posts/${wpPostId}?_fields=id,status,link`,
    { headers: authHeaders, timeout: 10000 }
  );
  return {
    status: res.data.status,
    link: res.data.link
  };
}

async function createCategory(site, categoryName) {
  const normalizedUrl = site.wpUrl.replace(/\/+$/, '');
  const appPassword = decrypt(site.encryptedAppPassword);
  const authHeaders = getAuthHeader(site.username, appPassword);
  const cleanName = String(categoryName || '').trim();
  if (!cleanName) throw new Error('Category name is required');

  try {
    const res = await axios.post(
      `${normalizedUrl}/wp-json/wp/v2/categories`,
      { name: cleanName },
      {
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );
    return {
      id: res.data.id,
      name: res.data.name,
      slug: res.data.slug
    };
  } catch (error) {
    const code = error.response?.data?.code;
    const existingId = error.response?.data?.data?.term_id;
    if (code === 'term_exists' && existingId) {
      return {
        id: existingId,
        name: cleanName,
        slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      };
    }
    const msg = error.response?.data?.message || error.message;
    throw new Error(`Failed to create WordPress category: ${msg}`);
  }
}

async function updateCategory(site, categoryId, newName) {
  const normalizedUrl = site.wpUrl.replace(/\/+$/, '');
  const appPassword = decrypt(site.encryptedAppPassword);
  const authHeaders = getAuthHeader(site.username, appPassword);
  const cleanName = String(newName || '').trim();
  if (!cleanName) throw new Error('Category name is required');

  try {
    const res = await axios.post(
      `${normalizedUrl}/wp-json/wp/v2/categories/${categoryId}`,
      { name: cleanName },
      {
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );
    return {
      id: res.data.id,
      name: res.data.name,
      slug: res.data.slug
    };
  } catch (error) {
    const msg = error.response?.data?.message || error.message;
    throw new Error(`Failed to update WordPress category: ${msg}`);
  }
}

async function updateExistingPostFields(site, postJob) {
  if (!postJob.wpPostId) return null;
  const normalizedUrl = site.wpUrl.replace(/\/+$/, '');
  const appPassword = decrypt(site.encryptedAppPassword);
  const authHeaders = getAuthHeader(site.username, appPassword);

  const payload = {
    title: postJob.title || postJob.keyword,
    slug: postJob.slug || undefined,
    excerpt: postJob.metaDescription || ''
  };
  if (postJob.categoryId) {
    payload.categories = [Number(postJob.categoryId)];
  }
  if (postJob.htmlContent) {
    payload.content = postJob.htmlContent;
  }

  const res = await axios.post(
    `${normalizedUrl}/wp-json/wp/v2/posts/${postJob.wpPostId}`,
    payload,
    {
      headers: {
        ...authHeaders,
        'Content-Type': 'application/json'
      },
      timeout: 20000
    }
  );
  return {
    wpPostId: res.data.id,
    wpLiveUrl: res.data.link
  };
}

module.exports = {
  testAndSyncSite,
  uploadFeaturedImage,
  upsertScheduledPost,
  getPostStatus,
  createCategory,
  updateCategory,
  updateExistingPostFields
};
