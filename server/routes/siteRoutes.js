const express = require('express');
const router = express.Router();
const Site = require('../models/Site');
const { encrypt, decrypt } = require('../services/cryptoService');
const wordpressService = require('../services/wordpressService');

// GET all sites
router.get('/', async (req, res) => {
  try {
    const sites = await Site.find().sort({ createdAt: -1 });
    const sanitized = sites.map(site => ({
      _id: site._id,
      name: site.name,
      wpUrl: site.wpUrl,
      username: site.username,
      categories: site.categories || [],
      createdAt: site.createdAt,
      hasPassword: Boolean(site.encryptedAppPassword)
    }));
    res.json(sanitized);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Test connection on the fly
router.post('/test-connection', async (req, res) => {
  const { wpUrl, username, appPassword } = req.body;
  if (!wpUrl || !username || !appPassword) {
    return res.status(400).json({ error: 'wpUrl, username, and appPassword are required' });
  }

  try {
    const result = await wordpressService.testAndSyncSite(wpUrl, username, appPassword);
    res.json({
      success: true,
      message: `Successfully connected as "${result.user.name}" (ID: ${result.user.id})`,
      categoriesCount: result.categories.length,
      categories: result.categories
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// CREATE site
router.post('/', async (req, res) => {
  const { name, wpUrl, username, appPassword } = req.body;
  if (!name || !wpUrl || !username || !appPassword) {
    return res.status(400).json({ error: 'All fields (name, wpUrl, username, appPassword) are required' });
  }

  try {
    // 1. Test and retrieve categories first
    const testResult = await wordpressService.testAndSyncSite(wpUrl, username, appPassword);

    // 2. Encrypt password and save
    const encrypted = encrypt(appPassword.replace(/\s+/g, ''));
    const site = new Site({
      name,
      wpUrl,
      username,
      encryptedAppPassword: encrypted,
      categories: testResult.categories
    });

    await site.save();

    res.status(201).json({
      _id: site._id,
      name: site.name,
      wpUrl: site.wpUrl,
      username: site.username,
      categories: site.categories,
      createdAt: site.createdAt,
      hasPassword: true,
      message: `Connected successfully! Synced ${testResult.categories.length} categories.`
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// RE-SYNC categories
router.post('/:id/sync', async (req, res) => {
  try {
    const site = await Site.findById(req.params.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const rawPassword = decrypt(site.encryptedAppPassword);
    const result = await wordpressService.testAndSyncSite(site.wpUrl, site.username, rawPassword);

    site.categories = result.categories;
    await site.save();

    res.json({
      success: true,
      message: `Synced ${result.categories.length} categories successfully`,
      categories: site.categories
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// CREATE a new WordPress category directly on the site & save in DB
router.post('/:id/categories', async (req, res) => {
  const { name } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Category name is required' });
  }

  try {
    const site = await Site.findById(req.params.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const category = await wordpressService.createCategory(site, name);
    const exists = (site.categories || []).some(c => c.id === category.id);
    if (!exists) {
      site.categories.push(category);
      site.categories.sort((a, b) => a.name.localeCompare(b.name));
      await site.save();
    }

    res.status(201).json({
      success: true,
      category,
      categories: site.categories,
      message: `Category "${category.name}" created on WordPress!`
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// UPDATE / RENAME an existing WordPress category
router.put('/:id/categories/:catId', async (req, res) => {
  const { name } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Category name is required' });
  }

  try {
    const site = await Site.findById(req.params.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    const catId = Number(req.params.catId);
    const updatedCategory = await wordpressService.updateCategory(site, catId, name);
    site.categories = (site.categories || []).map(c =>
      c.id === catId ? updatedCategory : c
    );
    site.categories.sort((a, b) => a.name.localeCompare(b.name));
    await site.save();

    res.json({
      success: true,
      category: updatedCategory,
      categories: site.categories,
      message: `Category updated to "${updatedCategory.name}" on WordPress!`
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// UPDATE site
router.put('/:id', async (req, res) => {
  const { name, wpUrl, username, appPassword } = req.body;
  try {
    const site = await Site.findById(req.params.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }

    if (name) site.name = name;
    if (wpUrl) site.wpUrl = wpUrl;
    if (username) site.username = username;
    if (appPassword) {
      site.encryptedAppPassword = encrypt(appPassword.replace(/\s+/g, ''));
    }

    // If credentials or URL changed, try re-syncing categories
    if (wpUrl || username || appPassword) {
      const activePassword = appPassword ? appPassword.replace(/\s+/g, '') : decrypt(site.encryptedAppPassword);
      try {
        const result = await wordpressService.testAndSyncSite(site.wpUrl, site.username, activePassword);
        site.categories = result.categories;
      } catch (syncErr) {
        console.warn('Could not re-sync categories during update:', syncErr.message);
      }
    }

    await site.save();

    res.json({
      _id: site._id,
      name: site.name,
      wpUrl: site.wpUrl,
      username: site.username,
      categories: site.categories,
      createdAt: site.createdAt,
      hasPassword: Boolean(site.encryptedAppPassword)
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE site
router.delete('/:id', async (req, res) => {
  try {
    const site = await Site.findByIdAndDelete(req.params.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found' });
    }
    const Settings = require('../models/Settings');
    await Settings.findOneAndUpdate({}, { demoSiteDismissed: true }, { upsert: true });
    res.json({ success: true, message: 'Site deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
