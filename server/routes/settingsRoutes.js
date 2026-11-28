const express = require('express');
const router = express.Router();
const Settings = require('../models/Settings');
const { encrypt, decrypt } = require('../services/cryptoService');

async function getOrInitSettings() {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = new Settings();
    if (process.env.GEMINI_API_KEY) {
      settings.encryptedGeminiApiKey = encrypt(process.env.GEMINI_API_KEY.trim());
    }
    if (process.env.PEXELS_API_KEY) {
      settings.encryptedPexelsApiKey = encrypt(process.env.PEXELS_API_KEY.trim());
    }
    await settings.save();
  }
  return settings;
}

// GET settings info (keys masked for security)
router.get('/', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const rawGemini = decrypt(settings.encryptedGeminiApiKey) || process.env.GEMINI_API_KEY || '';
    const rawPexels = decrypt(settings.encryptedPexelsApiKey) || process.env.PEXELS_API_KEY || '';

    const mask = (key) => {
      if (!key) return '';
      if (key.length <= 8) return '********';
      return `${key.slice(0, 4)}...${key.slice(-4)}`;
    };

    res.json({
      hasGeminiKey: Boolean(rawGemini),
      geminiPreview: mask(rawGemini),
      hasPexelsKey: Boolean(rawPexels),
      pexelsPreview: mask(rawPexels)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPDATE settings
router.post('/', async (req, res) => {
  const { geminiApiKey, pexelsApiKey } = req.body;
  try {
    const settings = await getOrInitSettings();

    if (geminiApiKey !== undefined) {
      settings.encryptedGeminiApiKey = geminiApiKey.trim() ? encrypt(geminiApiKey.trim()) : '';
    }
    if (pexelsApiKey !== undefined) {
      settings.encryptedPexelsApiKey = pexelsApiKey.trim() ? encrypt(pexelsApiKey.trim()) : '';
    }

    settings.updatedAt = new Date();
    await settings.save();

    res.json({
      success: true,
      message: 'API configuration saved successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
