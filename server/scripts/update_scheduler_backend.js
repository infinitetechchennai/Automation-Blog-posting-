const fs = require('fs');

let code = fs.readFileSync('server/routes/jobRoutes.js', 'utf8');

// 1. In processJobGeneration, add auto-schedule support if job.scheduledAtUtc is set
const oldProcess = /job\.featuredMediaId = null;\s*job\.featuredImageUrl = null;\s*job\.status = 'ready_to_schedule';\s*job\.errorLog = '';\s*await job\.save\(\);\s*return job;/;

const newProcess = `job.featuredMediaId = null;
    job.featuredImageUrl = null;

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
    return job;`;

code = code.replace(oldProcess, newProcess);

// 2. In router.post('/bulk', ...), accept scheduleConfig
const oldBulk = /let \{ keywords, siteId, templateId, categoryId, generateNow \} = req\.body;/;
const newBulk = `let { keywords, siteId, templateId, categoryId, generateNow, scheduleConfig } = req.body;`;
code = code.replace(oldBulk, newBulk);

const oldJobCreateLoop = /for \(const kw of keywordList\) \{\s*const job = new PostJob\(\{[\s\S]*?\}\);\s*await job\.save\(\);\s*createdJobs\.push\(job\);\s*\}/;

const newJobCreateLoop = `for (let i = 0; i < keywordList.length; i++) {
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

      const job = new PostJob({
        siteId,
        templateId,
        keyword: kw,
        categoryId: categoryId ? Number(categoryId) : null,
        scheduledAtUtc: scheduledAtUtc && !isNaN(scheduledAtUtc.getTime()) ? scheduledAtUtc : null,
        status: 'queued'
      });
      await job.save();
      createdJobs.push(job);
    }`;

code = code.replace(oldJobCreateLoop, newJobCreateLoop);

// 3. In router.post('/bulk-schedule', ...), support customSchedules array
const oldBulkSchedule = /\/\/ AUTO-DRIP BULK SCHEDULER HELPER[\s\S]*?res\.json\(\{[\s\S]*?message: `Successfully scheduled[\s\S]*?\}\);/;

const newBulkSchedule = `// AUTO-DRIP BULK SCHEDULER HELPER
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
    });`;

code = code.replace(oldBulkSchedule, newBulkSchedule);

fs.writeFileSync('server/routes/jobRoutes.js', code, 'utf8');
console.log('jobRoutes.js successfully updated.');
