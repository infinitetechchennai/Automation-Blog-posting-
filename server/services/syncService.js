const PostJob = require('../models/PostJob');
const wordpressService = require('./wordpressService');

let isSyncing = false;
let lastSyncAt = 0;

/**
 * Checks all 'scheduled' jobs whose scheduledAtUtc has passed against WordPress.
 * If WordPress has published them (status === 'publish'), updates MongoDB status to 'published'.
 * @param {object} options
 * @param {number} options.minIntervalMs Minimum cooldown between runs (default 0 for background timer)
 */
async function syncDueScheduledJobs({ minIntervalMs = 0 } = {}) {
  const now = Date.now();
  if (isSyncing) return { skipped: true, updated: 0 };
  if (minIntervalMs > 0 && now - lastSyncAt < minIntervalMs) {
    return { skipped: true, updated: 0 };
  }

  isSyncing = true;
  lastSyncAt = now;
  let updated = 0;

  try {
    const dueJobs = await PostJob.find({
      status: 'scheduled',
      scheduledAtUtc: { $lte: new Date(now) },
      wpPostId: { $ne: null }
    })
      .select('_id siteId wpPostId wpLiveUrl')
      .populate('siteId');

    if (dueJobs.length === 0) {
      return { skipped: false, updated: 0 };
    }

    const batchSize = 5;
    for (let i = 0; i < dueJobs.length; i += batchSize) {
      const batch = dueJobs.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (job) => {
          if (!job.siteId || !job.siteId.wpUrl || !job.siteId.encryptedAppPassword) return;
          try {
            const wpInfo = await wordpressService.getPostStatus(job.siteId, job.wpPostId);
            if (wpInfo.status === 'publish') {
              await PostJob.updateOne(
                { _id: job._id },
                {
                  $set: {
                    status: 'published',
                    wpLiveUrl: wpInfo.link || job.wpLiveUrl
                  }
                }
              );
              updated++;
            }
          } catch (err) {
            // Silently skip individual network/WP errors so one failing site doesn't block others
            console.warn(`[SyncService] Failed checking WP post ${job.wpPostId}:`, err.message);
          }
        })
      );
    }

    if (updated > 0) {
      console.log(`[SyncService] Auto-updated ${updated} scheduled post(s) to published.`);
    }
    return { skipped: false, updated };
  } catch (err) {
    console.error('[SyncService] Error syncing scheduled posts:', err.message);
    return { skipped: false, updated, error: err.message };
  } finally {
    isSyncing = false;
  }
}

module.exports = { syncDueScheduledJobs };
