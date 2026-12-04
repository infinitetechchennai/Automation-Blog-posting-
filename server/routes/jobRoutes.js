const express = require('express');
const router = express.Router();
const PostJob = require('../models/PostJob');
const Site = require('../models/Site');
const BlogTemplate = require('../models/BlogTemplate');
const Settings = require('../models/Settings');
const { decrypt } = require('../services/cryptoService');
const { generateArticle, fetchAndUploadImage } = require('../services/aiService');
const wordpressService = require('../services/wordpressService');
const { syncDueScheduledJobs } = require('../services/syncService');
const { resolveCategoriesForKeywords } = require('../services/categoryMatcher');

// Helper to get active decrypted API keys
async function getActiveApiKeys() {
  const settings = await Settings.findOne();
  const geminiApiKey = (settings?.encryptedGeminiApiKey ? decrypt(settings.encryptedGeminiApiKey) : '') || process.env.GEMINI_API_KEY || '';
  const pexelsApiKey = (settings?.encryptedPexelsApiKey ? decrypt(settings.encryptedPexelsApiKey) : '') || process.env.PEXELS_API_KEY || '';
  return { geminiApiKey, pexelsApiKey };
}

// Background generation runner for a job
async function processJobGeneration(jobId) {
  const job = await PostJob.findById(jobId).populate('siteId').populate('templateId');
  if (!job) return;

  job.status = 'generating';
  job.errorLog = '';
  await job.save();

  try {
    const { geminiApiKey, pexelsApiKey } = await getActiveApiKeys();

    if (!job.templateId) {
      const defaultTpl = await BlogTemplate.findOne({ isDefault: true }) || await BlogTemplate.findOne();
      if (defaultTpl) {
        job.templateId = defaultTpl;
        await job.save();
      } else {
        throw new Error('Blog Template not found. Please create a template in Blog Templates.');
      }
    }

    if (!job.siteId) {
      const defaultSite = await Site.findOne();
      if (defaultSite) {
        job.siteId = defaultSite;
        await job.save();
      }
    }

    // 1. Generate article text via Gemini
    const contentResult = await generateArticle({
      keyword: job.keyword,
      template: job.templateId,
      geminiApiKey
    });

    job.title = contentResult.title;
    job.slug = contentResult.slug;
    job.metaDescription = contentResult.metaDescription;
    job.htmlContent = (contentResult.htmlContent || '')
      .replace(/<blockquote[^>]*>[\s\S]*?(?:SEO Title|Meta Description|URL Slug)[\s\S]*?<\/blockquote>/gi, '')
      .replace(/<!--\s*PART\s*1:[\s\S]*?-->/gi, '')
      .trim();

    // 2. Fetch and upload featured image if query generated
    // Generate & upload Pollinations AI image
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
          /src=["'](?:https:\/\/image\.pollinations\.ai\/[^"']*|\/api\/images\/pollinations[^"']*)["']/gi,
          'src="' + imgRes.featuredImageUrl + '"'
        );
      }
    } catch (e) {
      console.warn('[Job Runner] Pollinations image step skipped:', e.message);
    }

    if (job.scheduledAtUtc) {
      try {
        const site = await Site.findById(job.siteId);
        if (site && site.wpUrl && site.username && site.encryptedAppPassword) {
          const wpResult = await wordpressService.upsertScheduledPost(site, job, 'future');
          job.wpPostId = wpResult.wpPostId;
          job.wpLiveUrl = wpResult.wpLiveUrl;
          job.status = 'scheduled';
        } else {
          job.status = 'ready_to_schedule';
        }
      } catch (schedErr) {
        console.warn('[Job Runner] Auto-schedule sync failed for "' + job.keyword + '":', schedErr.message);
        job.status = 'ready_to_schedule';
        job.errorLog = 'Generated, but schedule sync failed: ' + schedErr.message;
      }
    } else {
      job.status = 'ready_to_schedule';
    }

    job.errorLog = job.errorLog || '';
    await job.save();
    return job;
  } catch (error) {
    console.error(`[Job Runner] Job ${jobId} failed:`, error.message);
    job.status = 'failed';
    job.errorLog = error.message;
    await job.save();
    return job;
  }
}

// GET jobs stats
router.get('/stats', async (req, res) => {
  try {
    const [total, queued, generating, readyToSchedule, scheduled, published, failed] = await Promise.all([
      PostJob.countDocuments(),
      PostJob.countDocuments({ status: 'queued' }),
      PostJob.countDocuments({ status: 'generating' }),
      PostJob.countDocuments({ status: 'ready_to_schedule' }),
      PostJob.countDocuments({ status: 'scheduled' }),
      PostJob.countDocuments({ status: 'published' }),
      PostJob.countDocuments({ status: 'failed' })
    ]);

    res.json({
      total,
      queued,
      generating,
      ready_to_schedule: readyToSchedule,
      scheduled,
      published,
      failed
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET all jobs (filterable)
router.get('/', async (req, res) => {
  try {
    // Sync any due scheduled posts with WordPress (at most once every 15s, max 3s wait)
    await Promise.race([
      syncDueScheduledJobs({ minIntervalMs: 15000 }),
      new Promise(resolve => setTimeout(resolve, 3000))
    ]);

    const { status, siteId, search } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (siteId && siteId !== 'all') {
      filter.siteId = siteId;
    }
    if (search) {
      filter.$or = [
        { keyword: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }

    const jobs = await PostJob.find(filter)
      .select('-htmlContent')
      .populate('siteId', 'name wpUrl')
      .populate('templateId', 'name')
      .sort({ createdAt: -1 })
      .allowDiskUse(true)
      .lean();

    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// BULK CREATE jobs from multi-line keywords
router.post('/bulk', async (req, res) => {
  let { keywords, siteId, templateId, categoryId, autoMatchCategory, generateNow, scheduleConfig } = req.body;

  try {
    if (!siteId) {
      const defaultSite = await Site.findOne();
      if (defaultSite) siteId = defaultSite._id;
    }
    if (!templateId) {
      const defaultTpl = await BlogTemplate.findOne({ isDefault: true }) || await BlogTemplate.findOne();
      if (defaultTpl) templateId = defaultTpl._id;
    }

    if (!siteId || !templateId) {
      return res.status(400).json({ error: 'Site and Template are required. Please ensure a site and a template are configured.' });
    }

    let keywordList = [];
    if (Array.isArray(keywords)) {
      keywordList = keywords.map(k => String(k).trim()).filter(Boolean);
    } else if (typeof keywords === 'string') {
      keywordList = keywords
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
    }

    if (keywordList.length === 0) {
      return res.status(400).json({ error: 'At least one valid keyword is required' });
    }

    // Resolve per-keyword WordPress categories if auto-match mode is selected
    const isAutoCategory = autoMatchCategory === true || categoryId === 'auto';
    let keywordToCatId = new Map();
    let updatedCategories = null;
    if (isAutoCategory) {
      const site = await Site.findById(siteId);
      if (site) {
        const resolved = await resolveCategoriesForKeywords(site, keywordList);
        keywordToCatId = resolved.keywordToCatId;
        if (resolved.siteModified) {
          updatedCategories = site.categories;
        }
      }
    }

    const createdJobs = [];
    for (let i = 0; i < keywordList.length; i++) {
      const kw = keywordList[i];
      let scheduledAtUtc = null;

      if (scheduleConfig && scheduleConfig.enabled) {
        if (scheduleConfig.schedules && scheduleConfig.schedules[i]?.scheduledAtUtc) {
          scheduledAtUtc = new Date(scheduleConfig.schedules[i].scheduledAtUtc);
        } else if (scheduleConfig.startDateTimeUtc) {
          const base = new Date(scheduleConfig.startDateTimeUtc);
          const intervalHours = Number(scheduleConfig.intervalHours) || 24;
          scheduledAtUtc = new Date(base.getTime() + (i * intervalHours * 3600 * 1000));
        }
      }

      const resolvedCatId = isAutoCategory
        ? (keywordToCatId.get(kw) || null)
        : (categoryId ? Number(categoryId) : null);

      const job = new PostJob({
        siteId,
        templateId,
        keyword: kw,
        categoryId: resolvedCatId,
        scheduledAtUtc: scheduledAtUtc && !isNaN(scheduledAtUtc.getTime()) ? scheduledAtUtc : null,
        status: 'queued'
      });
      await job.save();
      createdJobs.push(job);
    }

    // Trigger generation asynchronously if requested
    if (generateNow) {
      (async () => {
        for (const job of createdJobs) {
          try {
            await processJobGeneration(job._id);
          } catch (e) {
            console.error('Auto generate error:', e);
          }
        }
      })();
    }

    res.status(201).json({
      success: true,
      count: createdJobs.length,
      jobs: createdJobs,
      updatedCategories,
      message: `Successfully imported ${createdJobs.length} keywords into the queue.`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// MANUAL CREATE blog post (Draft, Schedule, or Publish Immediately)
router.post('/manual', async (req, res) => {
  try {
    let {
      siteId,
      templateId,
      categoryId,
      keyword,
      title,
      slug,
      metaDescription,
      htmlContent,
      featuredImageUrl,
      imageBase64,
      filename,
      action = 'draft', // 'draft' | 'future' | 'publish'
      scheduledAtUtc
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Article Title is required.' });
    }
    if (!htmlContent || !String(htmlContent).trim()) {
      return res.status(400).json({ error: 'Article Content is required.' });
    }

    const site = siteId ? await Site.findById(siteId) : await Site.findOne();
    if (!site) {
      return res.status(400).json({ error: 'Please connect a WordPress site first.' });
    }

    if (!templateId) {
      const defaultTpl = await BlogTemplate.findOne({ isDefault: true }) || await BlogTemplate.findOne();
      if (defaultTpl) templateId = defaultTpl._id;
    }

    const cleanTitle = String(title).trim();
    const cleanKeyword = String(keyword || cleanTitle).trim();
    const cleanSlug = String(slug || cleanTitle)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let finalImageUrl = featuredImageUrl ? String(featuredImageUrl).trim() : '';
    let finalMediaId = null;

    // Handle optional uploaded base64 image
    if (imageBase64) {
      const path = require('path');
      const fs = require('fs');
      const sharp = require('sharp');
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      let buffer = Buffer.from(base64Data, 'base64');
      buffer = await sharp(buffer)
        .resize(1200, 675, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 96, mozjpeg: true, chromaSubsampling: '4:4:4' })
        .toBuffer();

      const cleanFilename = (filename || cleanSlug || 'manual-post')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') + '-' + Date.now() + '.jpg';
      const altText = cleanTitle;

      if (site.wpUrl && site.username && site.encryptedAppPassword) {
        try {
          const uploadRes = await wordpressService.uploadFeaturedImage(
            site,
            buffer,
            cleanFilename,
            'image/jpeg',
            altText
          );
          if (uploadRes && uploadRes.source_url) {
            finalImageUrl = uploadRes.source_url;
            finalMediaId = uploadRes.id;
          }
        } catch (wpErr) {
          console.warn('[Manual Post] WP media upload warning:', wpErr.message);
        }
      }

      if (!finalImageUrl) {
        const uploadsDir = path.join(__dirname, '../public/uploads');
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }
        fs.writeFileSync(path.join(uploadsDir, cleanFilename), buffer);
        finalImageUrl = `/uploads/${cleanFilename}`;
      }
    }

    const job = new PostJob({
      siteId: site._id,
      templateId,
      keyword: cleanKeyword,
      title: cleanTitle,
      slug: cleanSlug,
      metaDescription: String(metaDescription || '').trim(),
      htmlContent: String(htmlContent),
      categoryId: categoryId ? Number(categoryId) : null,
      featuredImageUrl: finalImageUrl,
      featuredMediaId: finalMediaId,
      scheduledAtUtc: scheduledAtUtc ? new Date(scheduledAtUtc) : null,
      status: 'ready_to_schedule'
    });

    if (action === 'future' || action === 'publish') {
      if (action === 'future' && (!job.scheduledAtUtc || isNaN(job.scheduledAtUtc.getTime()))) {
        return res.status(400).json({ error: 'Valid scheduled date/time is required for scheduling.' });
      }
      const wpResult = await wordpressService.upsertScheduledPost(site, job, action);
      job.wpPostId = wpResult.wpPostId;
      job.wpLiveUrl = wpResult.wpLiveUrl;
      if (action === 'future') {
        job.status = 'scheduled';
      } else {
        job.status = 'published';
        job.scheduledAtUtc = new Date();
      }
    }

    await job.save();
    await job.populate([
      { path: 'siteId', select: 'name wpUrl' },
      { path: 'templateId', select: 'name' }
    ]);

    res.status(201).json({
      success: true,
      job,
      message:
        action === 'publish'
          ? 'Blog post published live to WordPress!'
          : action === 'future'
          ? `Blog post scheduled on WordPress for ${new Date(job.scheduledAtUtc).toUTCString()}`
          : 'Blog post saved as draft locally.'
    });
  } catch (error) {
    console.error('[Manual Post] Error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

// GET single job
router.get('/:id', async (req, res) => {
  try {
    const job = await PostJob.findById(req.params.id)
      .populate('siteId', 'name wpUrl categories')
      .populate('templateId', 'name systemPrompt');
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPDATE job fields (preview & editor drawer)
router.put('/:id', async (req, res) => {
  try {
    const job = await PostJob.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const {
      title,
      slug,
      metaDescription,
      htmlContent,
      categoryId,
      featuredImageUrl,
      featuredMediaId,
      scheduledAtUtc,
      status
    } = req.body;

    if (title !== undefined) job.title = title;
    if (slug !== undefined) job.slug = slug;
    if (metaDescription !== undefined) job.metaDescription = metaDescription;
    if (htmlContent !== undefined) job.htmlContent = htmlContent;
    if (categoryId !== undefined) job.categoryId = categoryId ? Number(categoryId) : null;
    if (featuredImageUrl !== undefined) {
      job.featuredImageUrl = featuredImageUrl;
      if (job.htmlContent && featuredImageUrl && !featuredImageUrl.startsWith('/')) {
        job.htmlContent = job.htmlContent.replace(
          /src=["'](?:https:\/\/image\.pollinations\.ai\/[^"']*|\/api\/images\/pollinations[^"']*)["']/gi,
          'src="' + featuredImageUrl + '"'
        );
      }
    }
    if (featuredMediaId !== undefined) job.featuredMediaId = featuredMediaId;
    if (scheduledAtUtc !== undefined) job.scheduledAtUtc = scheduledAtUtc ? new Date(scheduledAtUtc) : null;
    if (status !== undefined) job.status = status;

    await job.save();

    // If post already exists on WordPress (published or scheduled), sync updated fields (category, title, content, etc.)
    let wpSynced = false;
    if (job.wpPostId && ['published', 'scheduled'].includes(job.status)) {
      try {
        const site = await Site.findById(job.siteId);
        if (site) {
          await wordpressService.updateExistingPostFields(site, job);
          wpSynced = true;
        }
      } catch (wpErr) {
        console.warn('[JobRoutes] WordPress field sync on save failed:', wpErr.message);
      }
    }

    await job.populate([
      { path: 'siteId', select: 'name wpUrl' },
      { path: 'templateId', select: 'name' }
    ]);

    res.json({ ...job.toObject(), wpSynced });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GENERATE single job
router.post('/:id/generate', async (req, res) => {
  try {
    const job = await PostJob.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const updatedJob = await processJobGeneration(job._id);
    res.json(updatedJob);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// REGENERATE POLLINATIONS AI IMAGE
router.post('/:id/regenerate-image', async (req, res) => {
  try {
    const job = await PostJob.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const { downloadPollinationsImageBuffer } = require('../services/imageService');
    const imgData = await downloadPollinationsImageBuffer(job.keyword, { forcePollinations: true, title: job.title });
    
    let newImageUrl = imgData.sourceUrl;
    let newMediaId = null;

    const site = await Site.findById(job.siteId);
    if (site && site.wpUrl && site.username && site.encryptedAppPassword) {
      try {
        const cleanFilename = (job.keyword || 'ai-image').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now() + '.jpg';
        const altText = (job.title || job.keyword) + ' - Enterprise Architecture';
        const uploadRes = await wordpressService.uploadFeaturedImage(
          site,
          imgData.buffer,
          cleanFilename,
          'image/jpeg',
          altText
        );
        if (uploadRes && uploadRes.source_url) {
          newImageUrl = uploadRes.source_url;
          newMediaId = uploadRes.id;
        }
      } catch (wpErr) {
        console.warn('[Regenerate Image] WP upload skipped:', wpErr.message);
      }
    }

    job.featuredImageUrl = newImageUrl;
    if (newMediaId) job.featuredMediaId = newMediaId;

    if (job.htmlContent) {
      job.htmlContent = job.htmlContent.replace(
        /src=["'](?:\/api\/images\/pollinations[^"']*|https:\/\/image\.pollinations\.ai\/[^"']*|https:\/\/[^"']+\/uploads\/[^"']+)["']/gi,
        `src="${newImageUrl}"`
      );
    }

    await job.save();

    // If already published/scheduled on WordPress, sync the update to WordPress
    if (job.wpPostId && site) {
      try {
        await wordpressService.upsertScheduledPost(site, job, job.status === 'published' ? 'publish' : 'future');
      } catch (syncErr) {
        console.warn('[Regenerate Image] WP post sync error:', syncErr.message);
      }
    }

    res.json({
      success: true,
      job,
      message: 'Image generated and updated successfully!'
    });
  } catch (error) {
    console.error('[Regenerate Image] Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// UPLOAD CUSTOM IMAGE (BASE64)
router.post('/:id/upload-image', async (req, res) => {
  try {
    const job = await PostJob.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const { imageBase64, filename, altText: userAltText } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'No image data provided. Expected imageBase64.' });
    }

    // Extract raw base64 buffer
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    let buffer = Buffer.from(base64Data, 'base64');

    // Process with sharp for web optimization
    const sharp = require('sharp');
    buffer = await sharp(buffer)
      .resize(1200, 675, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 96, mozjpeg: true, chromaSubsampling: '4:4:4' })
      .toBuffer();

    const cleanFilename = (filename || job.keyword || 'custom-image')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + '-' + Date.now() + '.jpg';
    
    const altText = userAltText || (job.title || job.keyword) + ' - Custom Image';

    let newImageUrl = null;
    let newMediaId = null;

    // 1. Try uploading to WordPress media library if connected
    const site = await Site.findById(job.siteId);
    if (site && site.wpUrl && site.username && site.encryptedAppPassword) {
      try {
        const uploadRes = await wordpressService.uploadFeaturedImage(
          site,
          buffer,
          cleanFilename,
          'image/jpeg',
          altText
        );
        if (uploadRes && uploadRes.source_url) {
          newImageUrl = uploadRes.source_url;
          newMediaId = uploadRes.id;
        }
      } catch (wpErr) {
        console.warn('[Upload Image] WP media library upload warning:', wpErr.message);
      }
    }

    // 2. If not uploaded to WordPress (e.g. offline/no WP), save locally in server/public/uploads
    if (!newImageUrl) {
      const fs = require('fs');
      const uploadsDir = path.join(__dirname, '../public/uploads');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      const localFilePath = path.join(uploadsDir, cleanFilename);
      fs.writeFileSync(localFilePath, buffer);
      newImageUrl = `/uploads/${cleanFilename}`;
    }

    // 3. Update job in MongoDB
    job.featuredImageUrl = newImageUrl;
    if (newMediaId) job.featuredMediaId = newMediaId;

    if (job.htmlContent) {
      if (job.htmlContent.includes('<figure class="wp-block-image')) {
        job.htmlContent = job.htmlContent.replace(
          /<figure[^>]*class=["']wp-block-image[^"']*["'][^>]*>[\s\S]*?<\/figure>/gi,
          `<figure class="wp-block-image size-large" style="margin: 28px 0; text-align: center;"><img fetchpriority="high" decoding="async" src="${newImageUrl}" alt="${altText}" class="wp-image-pollinations" style="width: 100%; max-width: 100%; height: auto; display: block; margin: 0 auto; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);" /></figure>`
        );
      } else if (job.htmlContent.includes('<h2')) {
        const figureBlock = `<figure class="wp-block-image size-large" style="margin: 28px 0; text-align: center;"><img fetchpriority="high" decoding="async" src="${newImageUrl}" alt="${altText}" class="wp-image-pollinations" style="width: 100%; max-width: 100%; height: auto; display: block; margin: 0 auto; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);" /></figure>\n\n`;
        job.htmlContent = job.htmlContent.replace('<h2', figureBlock + '<h2');
      }
    }

    await job.save();

    // 4. Synchronize with WordPress if post is published/scheduled
    if (job.wpPostId && site) {
      try {
        await wordpressService.upsertScheduledPost(site, job, job.status === 'published' ? 'publish' : 'future');
      } catch (syncErr) {
        console.warn('[Upload Image] WP post sync error:', syncErr.message);
      }
    }

    res.json({
      success: true,
      job,
      featuredImageUrl: newImageUrl,
      featuredMediaId: newMediaId,
      message: 'Custom image uploaded and updated successfully!'
    });
  } catch (error) {
    console.error('[Upload Image] Error:', error.message);
    res.status(500).json({ error: 'Failed to upload image: ' + error.message });
  }
});

// GENERATE ALL queued/failed jobs
router.post('/generate-all', async (req, res) => {
  try {
    const jobs = await PostJob.find({ status: { $in: ['queued', 'failed'] } });
    
    // Start background processing so response returns immediately
    (async () => {
      for (const job of jobs) {
        try {
          await processJobGeneration(job._id);
        } catch (e) {
          console.error(`Error in bulk generation for job ${job._id}:`, e);
        }
      }
    })();

    res.json({
      success: true,
      message: `Started generating ${jobs.length} posts in the background.`,
      count: jobs.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// SCHEDULE / PUBLISH / DRAFT on WordPress
router.post('/:id/schedule', async (req, res) => {
  const { mode = 'future', scheduledAtUtc } = req.body;
  // mode: "future" | "publish" | "draft"

  try {
    const job = await PostJob.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const site = await Site.findById(job.siteId);
    if (!site) {
      return res.status(404).json({ error: 'Associated WordPress site not found' });
    }

    if (scheduledAtUtc && mode !== 'publish') {
      job.scheduledAtUtc = new Date(scheduledAtUtc);
    }

    if (mode === 'future' && !job.scheduledAtUtc) {
      return res.status(400).json({ error: 'Valid scheduled date/time is required for future posts' });
    }

    // Call WordPress REST API
    const wpResult = await wordpressService.upsertScheduledPost(site, job, mode);

    job.wpPostId = wpResult.wpPostId;
    job.wpLiveUrl = wpResult.wpLiveUrl;

    if (mode === 'future') {
      job.status = 'scheduled';
    } else if (mode === 'publish') {
      job.status = 'published';
      job.scheduledAtUtc = new Date();
    } else {
      job.status = 'ready_to_schedule';
      job.scheduledAtUtc = null;
    }

    job.errorLog = '';
    await job.save();

    await job.populate([
      { path: 'siteId', select: 'name wpUrl' },
      { path: 'templateId', select: 'name' }
    ]);

    res.json({
      success: true,
      job,
      message: mode === 'future'
        ? `Scheduled successfully on WordPress for ${new Date(job.scheduledAtUtc).toUTCString()}`
        : mode === 'publish'
        ? 'Published immediately to WordPress!'
        : 'Saved as draft on WordPress'
    });
  } catch (error) {
    console.error('Schedule error:', error);
    try {
      const job = await PostJob.findById(req.params.id);
      if (job) {
        job.errorLog = error.message;
        await job.save();
      }
    } catch (saveErr) {}
    res.status(400).json({ error: error.message });
  }
});

// UNSCHEDULE TO DRAFT
router.post('/:id/unschedule', async (req, res) => {
  try {
    const job = await PostJob.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const site = await Site.findById(job.siteId);
    if (site && job.wpPostId) {
      await wordpressService.upsertScheduledPost(site, job, 'draft');
    }

    job.status = 'ready_to_schedule';
    job.scheduledAtUtc = null;
    await job.save();

    res.json({
      success: true,
      job,
      message: 'Unscheduled and reverted to draft status'
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// AUTO-DRIP BULK SCHEDULER HELPER
router.post('/bulk-schedule', async (req, res) => {
  const { jobIds, startDateTimeUtc, intervalHours = 24, customSchedules } = req.body;

  try {
    const results = [];
    const targetJobs = [];

    if (Array.isArray(customSchedules) && customSchedules.length > 0) {
      for (const item of customSchedules) {
        const job = await PostJob.findById(item.jobId);
        if (job) {
          targetJobs.push({
            job,
            date: new Date(item.scheduledAtUtc)
          });
        }
      }
    } else if (Array.isArray(jobIds) && jobIds.length > 0) {
      const baseDate = new Date(startDateTimeUtc || Date.now() + 86400000);
      const intervalMs = Number(intervalHours) * 60 * 60 * 1000;
      for (let i = 0; i < jobIds.length; i++) {
        const job = await PostJob.findById(jobIds[i]);
        if (job) {
          targetJobs.push({
            job,
            date: new Date(baseDate.getTime() + (i * intervalMs))
          });
        }
      }
    } else {
      return res.status(400).json({ error: 'Either customSchedules or jobIds array is required' });
    }

    for (const { job, date } of targetJobs) {
      const site = await Site.findById(job.siteId);
      if (!site) {
        job.errorLog = 'Site not found';
        await job.save();
        results.push({ id: job._id, success: false, error: 'Site not found' });
        continue;
      }

      job.scheduledAtUtc = date;

      try {
        const wpResult = await wordpressService.upsertScheduledPost(site, job, 'future');
        job.wpPostId = wpResult.wpPostId;
        job.wpLiveUrl = wpResult.wpLiveUrl;
        job.status = 'scheduled';
        job.errorLog = '';
        await job.save();
        results.push({ id: job._id, success: true, scheduledAt: date.toISOString(), wpPostId: wpResult.wpPostId });
      } catch (scheduleErr) {
        job.errorLog = scheduleErr.message;
        await job.save();
        results.push({ id: job._id, success: false, error: scheduleErr.message });
      }
    }

    const scheduledCount = results.filter(r => r.success).length;
    res.json({
      success: true,
      scheduledCount,
      totalCount: targetJobs.length,
      results,
      message: 'Successfully scheduled ' + scheduledCount + ' of ' + targetJobs.length + ' posts on WordPress!'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE single job
router.delete('/:id', async (req, res) => {
  try {
    const job = await PostJob.findByIdAndDelete(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
