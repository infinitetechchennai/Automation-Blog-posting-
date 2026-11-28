const mongoose = require('mongoose');
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { decrypt } = require('../services/cryptoService');
const { generateArticle } = require('../services/aiService');
const { downloadPollinationsImageBuffer } = require('../services/imageService');
const { uploadFeaturedImage, upsertScheduledPost } = require('../services/wordpressService');
const axios = require('axios');

async function fixPost() {
  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to Atlas.');

  const Site = mongoose.model('Site', new mongoose.Schema({}, { strict: false }));
  const PostJob = mongoose.model('PostJob', new mongoose.Schema({}, { strict: false }));
  const Settings = mongoose.model('Settings', new mongoose.Schema({}, { strict: false }));

  // 1. Remove Demo Site permanently
  const demoDel = await Site.deleteMany({ name: /Demo WP/i });
  console.log(`Deleted demo sites: ${demoDel.deletedCount}`);
  await Settings.findOneAndUpdate({ key: 'global' }, { demoSiteDismissed: true, hasInitialized: true }, { upsert: true });

  // 2. Fetch the infinitetechai site
  const site = await Site.findOne({ name: 'infinitetechai' });
  if (!site) {
    console.error('Site infinitetechai not found in DB!');
    await mongoose.disconnect();
    return;
  }
  console.log('Found site:', site.name, site.wpUrl, site.username);

  // 3. Find or create the post job for 15829
  let job = await PostJob.findOne({ wpPostId: 15829 });
  if (!job) {
    console.log('Job 15829 not found by wpPostId, searching by keyword...');
    job = await PostJob.findOne({ keyword: /application develop/i });
  }

  const keyword = job ? job.keyword : 'application development';
  console.log(`Generating fresh high-quality article for keyword: "${keyword}"...`);

  // Generate fresh article with the updated clean CTA card
  const newArticle = await generateArticle({ keyword });
  console.log('Generated fresh article:', newArticle.title);
  console.log('Has new CTA banner:', newArticle.htmlContent.includes('article-bottom-cta'));

  // 4. Download 4K crisp visual (zero watermark, domain relevant)
  console.log('Fetching ultra-HD visual for topic...');
  const { buffer, sourceUrl } = await downloadPollinationsImageBuffer(keyword, { title: newArticle.title });
  console.log('Downloaded image buffer:', buffer.length, 'bytes. Source:', sourceUrl);

  // 5. Upload image to WordPress media library
  const cleanFilename = keyword.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.jpg';
  const altText = newArticle.title + ' - Enterprise Architecture';
  console.log('Uploading featured image to WordPress...');
  const mediaResult = await uploadFeaturedImage(site, buffer, cleanFilename, 'image/jpeg', altText);
  console.log('Uploaded featured media to WP. Media ID:', mediaResult.id, 'URL:', mediaResult.source_url);

  // 6. Untrash post 15829 on WordPress if needed, and update with new content
  const rawPassword = decrypt(site.encryptedAppPassword);
  const cleanPassword = (rawPassword || '').replace(/\s+/g, '');
  const token = Buffer.from(site.username + ':' + cleanPassword).toString('base64');
  const headers = {
    Authorization: 'Basic ' + token,
    'X-HTTP-Authorization': 'Basic ' + token,
    'User-Agent': 'wp-autoflow/1.0',
    'Content-Type': 'application/json'
  };
  const wpUrl = site.wpUrl.replace(/\/+$/, '');

  // Untrash post
  try {
    console.log('Restoring post 15829 from trash...');
    await axios.post(`${wpUrl}/wp-json/wp/v2/posts/15829`, { status: 'draft' }, { headers, timeout: 15000 });
  } catch (tErr) {
    console.warn('Untrash notice:', tErr.response?.data?.message || tErr.message);
  }

  // Update post job object
  if (!job) {
    job = new PostJob({
      siteId: site._id,
      keyword,
      status: 'published',
      wpPostId: 15829
    });
  }

  job.title = newArticle.title;
  job.slug = newArticle.slug;
  job.metaDescription = newArticle.metaDescription;
  job.htmlContent = newArticle.htmlContent;
  job.featuredMediaId = mediaResult.id;
  job.featuredImageUrl = mediaResult.source_url;
  job.status = 'published';
  await job.save();

  // Push update to WordPress via upsertScheduledPost (mode: 'publish')
  console.log('Publishing updated article to WordPress post 15829...');
  const updateRes = await upsertScheduledPost(site, job, 'publish');
  console.log('SUCCESS! WordPress post updated:', updateRes.link, 'Status:', updateRes.status);

  // 7. Also refresh the seeded articles in Atlas to make sure all 4 have the new clean CTA
  console.log('Refreshing any other seeded post jobs in MongoDB Atlas...');
  const remainingJobs = await PostJob.find({ wpPostId: { $ne: 15829 }, status: 'ready_to_schedule' });
  for (const rJob of remainingJobs) {
    const refreshed = await generateArticle({ keyword: rJob.keyword });
    rJob.title = refreshed.title;
    rJob.htmlContent = refreshed.htmlContent;
    rJob.metaDescription = refreshed.metaDescription;
    await rJob.save();
    console.log(`Refreshed job: ${rJob.keyword}`);
  }

  console.log('All jobs and post 15829 successfully updated with clean CTA and high-contrast design!');
  await mongoose.disconnect();
}

fixPost().catch(err => {
  console.error('Error during post fix:', err);
  process.exit(1);
});
