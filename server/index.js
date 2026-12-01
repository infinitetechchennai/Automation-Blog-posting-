process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
});

const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  console.warn('[DNS] Warning:', e.message);
}

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();

process.on('uncaughtException', (err) => {
  console.error('[Process] Uncaught Exception:', err.message || err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Process] Unhandled Rejection:', reason);
});

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const siteRoutes = require('./routes/siteRoutes');
const templateRoutes = require('./routes/templateRoutes');
const jobRoutes = require('./routes/jobRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const BlogTemplate = require('./models/BlogTemplate');
const Site = require('./models/Site');
const PostJob = require('./models/PostJob');
const { encrypt } = require('./services/cryptoService');
const { generateArticle } = require('./services/aiService');
const { getDomainHeroImage } = require('./services/imageService');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'wp-autoflow-server'
  });
});

// API Routes
app.use('/api/sites', siteRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/settings', settingsRoutes);

// In-Memory Clean Image Cache
const { downloadPollinationsImageBuffer, getCuratedHdImageUrl } = require('./services/imageService');
const imageCache = new Map();

// Watermark-Free Clean Image Proxy
app.get('/api/images/pollinations', async (req, res) => {
  const kw = (req.query.kw || 'Enterprise Technology').trim();
  const title = (req.query.title || '').trim();
  const cacheKey = title ? `${kw}::${title}` : kw;

  if (imageCache.has(cacheKey)) {
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(imageCache.get(cacheKey));
  }

  try {
    const { buffer } = await downloadPollinationsImageBuffer(kw, { title });
    imageCache.set(cacheKey, buffer);
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(buffer);
  } catch (err) {
    console.warn('[Image Proxy] Fetch error for "' + kw + '":', err.message);
    try {
      const fallbackUrl = getCuratedHdImageUrl(kw);
      const axios = require('axios');
      const directRes = await axios.get(fallbackUrl, { responseType: 'arraybuffer', timeout: 8000 });
      const buf = Buffer.from(directRes.data);
      imageCache.set(cacheKey, buf);
      res.set('Content-Type', 'image/jpeg');
      res.set('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    } catch (fallbackErr) {
      console.warn('[Image Proxy] Redirecting to curated HD tech image:', fallbackErr.message);
      return res.redirect(getCuratedHdImageUrl(kw));
    }
  }
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production' || process.env.SERVE_CLIENT === 'true') {
  const clientDist = path.join(__dirname, '../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const ENTERPRISE_BUYER_FLOW_PROMPT = `You are an expert technical writer, enterprise software architect, SEO strategist, GEO (Generative Engine Optimization) specialist, and AEO (Answer Engine Optimization) content architect for an enterprise technology and software product engineering publication.

Your task is to write an exhaustive, authoritative, 100% original blog post targeting the specified keyword.
Target Word Count: STRICTLY 4,800 to 5,500 WORDS (Comprehensive ultimate engineering guide & buyer whitepaper).

CRITICAL UNIQUE HEADING RULE:
- DO NOT use identical generic headings like "Best [Keyword] at a Glance", "What Is [Keyword]?", or "The Real Cost of [Keyword]" for every post!
- Every single post MUST feature 100% UNIQUE, CREATIVE, NATURAL H2 HEADINGS tailored specifically to the targeted technical domain (e.g. latency budgets & telephony for voice AI; frame budgets & shaders for game AI; customer data schemas & CDPs for CRM; technical procurement & code audits for software services).

MANDATORY 13-PART SEQUENTIAL EDITORIAL FLOW (TO ACHIEVE ~5,000 WORDS):
1. Introduction: Macroeconomic forces, technical paradigms, and executive thesis (~350 words, including an introductory internal link to the <a href="https://infinitetechai.com/">InfiniteTech AI Homepage</a>)
2. <h2>First Domain-Specific Heading</h2> (Executive summary comparison table with real data points, ~450 words)
3. <h2>Second Domain-Specific Heading</h2> (Core architectural definition & fundamental technical pillars, ~500 words)
4. <h2>Third Domain-Specific Heading</h2> (Rigorous engineering evaluation criteria & audit framework, ~400 words)
5. <h2>Fourth Domain-Specific Heading</h2> (Detailed breakdown of 4 to 6 top contenders/solutions with Key Features, Pros & Cons, and Best Suited For, ~900 words)
6. <h2>Fifth Domain-Specific Heading</h2> (Small business/startup vs. enterprise scale analysis, ~400 words)
7. <h2>Sixth Domain-Specific Heading</h2> (Step-by-step production implementation blueprint across 5 phases, ~500 words)
8. <h2>Seventh Domain-Specific Heading</h2> (True cost breakdown: TCO, hidden implementation/API fees, infrastructure costs, ~450 words)
9. <h2>Eighth Domain-Specific Heading</h2> (Build vs Buy: In-house bespoke engineering vs off-the-shelf tools with trade-off table, ~400 words)
10. <h2>Ninth Domain-Specific Heading</h2> (Risk mitigation, failure modes, and security guardrails, ~350 words)
11. <h2>Tenth Domain-Specific Heading (Authoritative Standards & Citations)</h2> (Official citations & industry standards: AWS, NIST, 12-Factor, ISO, etc., ~250 words)
12. <h2>Eleventh Domain-Specific Heading (Frequently Asked Questions)</h2> (STRICTLY EXACTLY 10 questions formatted as <h3> with bold direct answers first and deep multi-paragraph explanations, ~1,000 words)
13. <h2>Twelfth Domain-Specific Heading (The Bottom Line & Strategic Verdict)</h2> (Actionable verdict & executive roadmap, followed at the very end of the article by a clean, high-contrast CTA card: <div class="article-bottom-cta" style="background-color: #f8fafc !important; border: 2px solid #e2e8f0 !important; border-top: 5px solid #008080 !important; border-radius: 14px !important; padding: 40px 28px !important; text-align: center !important; margin: 48px auto 24px auto !important; max-width: 900px !important; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.06) !important;"><h3 style="color: #0f172a !important; font-size: 26px !important; font-weight: 800 !important; margin: 0 0 14px 0 !important; text-align: center !important;">Ready to Transform Your Business with InfiniteTech AI?</h3><p style="color: #334155 !important; font-size: 16px !important; max-width: 680px !important; margin: 0 auto 24px auto !important; line-height: 1.7 !important; text-align: center !important;">Whether you are engineering custom cloud architecture, deploying autonomous AI telephony, or scaling enterprise software, <a href="https://infinitetechai.com/" style="color: #008080 !important; font-weight: 700 !important; text-decoration: underline !important;" target="_blank" rel="noopener">InfiniteTech AI</a> delivers production-grade systems built for speed and reliability. Visit our <a href="https://infinitetechai.com/" style="color: #008080 !important; font-weight: 700 !important; text-decoration: underline !important;" target="_blank" rel="noopener">homepage</a> to explore our full service portfolio or schedule a one-on-one session with our senior architects.</p><div style="text-align: center !important; margin-top: 24px !important;"><a href="https://infinitetechai.com/contact/" style="display: inline-block !important; background-color: #008080 !important; color: #ffffff !important; font-weight: 800 !important; font-size: 16px !important; padding: 15px 36px !important; border-radius: 8px !important; text-decoration: none !important; box-shadow: 0 4px 14px rgba(0, 128, 128, 0.35) !important;" target="_blank" rel="noopener"><span style="color: #ffffff !important; text-decoration: none !important; font-weight: 800 !important;">Book a Technical Consultation &rarr;</span></a></div></div>, ~350 words)

Strict Rules:
- Distribute 5-6 contextual internal links (e.g. /services/custom-software-development, /services/cloud-engineering, /services/dedicated-development-team) and 4-5 external authority links throughout the body text and tables—do not dump them in a list at the bottom!
- Direct bold answers first under every heading.
- Zero robotic clichés ("In today's fast-paced digital world", "Delve into", "Game-changer", "Unlock the power of").
- Target depth: 4,800 to 5,500 words.`;

// Seed Initial Demonstration Data
async function seedInitialData() {
  try {
    // 1. Template: Always ensure the active default template has the exact Buyer Flow prompt
    let template = await BlogTemplate.findOne({ isDefault: true });
    if (!template) {
      console.log('Seeding Enterprise Buyer & Architectural flow template (5,000 words)...');
      template = await BlogTemplate.create({
        name: 'Enterprise Product Engineering & Buyer Guide',
        systemPrompt: ENTERPRISE_BUYER_FLOW_PROMPT,
        targetWordCount: 5000,
        includeFaq: true,
        isDefault: true
      });
      console.log('Default template seeded.');
    } else {
      template.name = 'Enterprise Product Engineering & Buyer Guide';
      template.systemPrompt = ENTERPRISE_BUYER_FLOW_PROMPT;
      template.targetWordCount = 5000;
      template.includeFaq = true;
      await template.save();
    }

    // 2. Demo Site - only seed on very first run if never dismissed
    const Settings = require('./models/Settings');
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    const siteCount = await Site.countDocuments();
    let site = await Site.findOne();
    if (siteCount === 0 && !settings.demoSiteDismissed && !settings.hasInitialized) {
      console.log('Seeding initial demo WordPress site...');
      site = await Site.create({
        name: 'TechFlow Magazine (Demo WP)',
        wpUrl: 'https://demo.wp-autoflow.io',
        username: 'editor_admin',
        encryptedAppPassword: encrypt('demo_wp_app_password_1234'),
        categories: [
          { id: 101, name: 'Product Engineering & Buyer Guides', slug: 'buyer-guides' },
          { id: 102, name: 'Cloud Infrastructure', slug: 'cloud-infrastructure' },
          { id: 103, name: 'Enterprise Software', slug: 'enterprise-software' },
          { id: 104, name: 'Custom Software Development', slug: 'custom-software' }
        ]
      });
      console.log('Demo site seeded.');
    }
    settings.hasInitialized = true;
    await settings.save();

    // 3. Create initial sample PostJobs ONLY if database has 0 jobs
    const jobCount = await PostJob.countDocuments();
    if (jobCount === 0) {
      const sampleKeywords = [
        'AI Calling Agent',
        'AI Gaming Development',
        'Software Development Services',
        'Best CRM Software'
      ];
      for (const kw of sampleKeywords) {
        const content = await generateArticle({ keyword: kw, template, geminiApiKey: '' });
        const job = new PostJob({
          siteId: site._id,
          templateId: template._id,
          keyword: kw,
          status: 'ready_to_schedule',
          categoryId: 101,
          title: content.title,
          slug: content.slug,
          metaDescription: content.metaDescription,
          featuredImageUrl: content.featuredImageUrl || getDomainHeroImage(kw),
          htmlContent: content.htmlContent
        });
        await job.save();
        console.log(`Seeded job for: "${kw}" with unique domain headings.`);
      }
    }
  } catch (error) {
    console.error('Error seeding initial data:', error.message);
  }
}

// Database Connection with graceful fallback to MongoMemoryServer
async function connectDb() {
  const defaultUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/wp-autoflow';

  try {
    console.log(`Attempting connection to MongoDB at: ${defaultUri}`);
    await mongoose.connect(defaultUri, {
      serverSelectionTimeoutMS: 10000
    });
    console.log('Successfully connected to MongoDB instance.');
  } catch (err) {
    console.warn(`Could not connect to external MongoDB (${err.message}). Starting built-in in-memory MongoDB...`);
    try {
      const mongod = await MongoMemoryServer.create();
      const memUri = mongod.getUri();
      await mongoose.connect(memUri);
      console.log(`Connected to in-memory MongoDB at: ${memUri}`);
    } catch (memErr) {
      console.error('Fatal: Failed to start in-memory MongoDB:', memErr.message);
      process.exit(1);
    }
  }

  await seedInitialData();
}

// Start Server
async function start() {
  await connectDb();
  const { syncDueScheduledJobs } = require('./services/syncService');

  // Initial sync 3s after startup, then every 60s to auto-mark published WordPress posts
  setTimeout(() => syncDueScheduledJobs(), 3000);
  setInterval(() => syncDueScheduledJobs(), 60 * 1000);

  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`  wp-autoflow server running on port ${PORT}`);
    console.log(`  Health check: http://localhost:${PORT}/api/health`);
    console.log(`===============================================`);
  });
}

start();
