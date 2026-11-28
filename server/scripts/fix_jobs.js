const mongoose = require('mongoose');

async function fixAndRerun() {
  await mongoose.connect('mongodb://127.0.0.1:27017/wp-autoflow');
  const PostJob = require('../models/PostJob');
  const BlogTemplate = require('../models/BlogTemplate');
  const Site = require('../models/Site');

  const defaultTpl = await BlogTemplate.findOne({ isDefault: true }) || await BlogTemplate.findOne();
  const defaultSite = await Site.findOne();

  console.log('Default Template:', defaultTpl?.name, defaultTpl?._id);
  console.log('Default Site:', defaultSite?.name, defaultSite?._id);

  const jobs = await PostJob.find({});
  console.log(`Found ${jobs.length} total jobs in database.`);

  for (const job of jobs) {
    let modified = false;
    if (!job.templateId && defaultTpl) {
      job.templateId = defaultTpl._id;
      modified = true;
    }
    if (!job.siteId && defaultSite) {
      job.siteId = defaultSite._id;
      modified = true;
    }
    if (job.status === 'failed') {
      job.status = 'queued';
      job.errorLog = '';
      modified = true;
      console.log(`Resetting failed job [${job.keyword}] to queued.`);
    }
    if (modified) {
      await job.save();
    }
    console.log(`Job: "${job.keyword}" | Status: ${job.status} | TemplateId: ${job.templateId}`);
  }

  await mongoose.disconnect();
  console.log('Finished updating jobs.');
}

fixAndRerun().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
