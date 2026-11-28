const express = require('express');
const router = express.Router();
const BlogTemplate = require('../models/BlogTemplate');

// GET all templates
router.get('/', async (req, res) => {
  try {
    const templates = await BlogTemplate.find().sort({ createdAt: -1 });
    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE template
router.post('/', async (req, res) => {
  const { name, systemPrompt, targetWordCount, includeFaq } = req.body;
  if (!name || !systemPrompt) {
    return res.status(400).json({ error: 'Name and systemPrompt are required' });
  }

  try {
    const template = new BlogTemplate({
      name,
      systemPrompt,
      targetWordCount: targetWordCount || 1200,
      includeFaq: includeFaq !== undefined ? includeFaq : true
    });
    await template.save();
    res.status(201).json(template);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// UPDATE template
router.put('/:id', async (req, res) => {
  const { name, systemPrompt, targetWordCount, includeFaq } = req.body;
  try {
    const template = await BlogTemplate.findById(req.params.id);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    if (name) template.name = name;
    if (systemPrompt) template.systemPrompt = systemPrompt;
    if (targetWordCount !== undefined) template.targetWordCount = targetWordCount;
    if (includeFaq !== undefined) template.includeFaq = includeFaq;

    await template.save();
    res.json(template);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE template
router.delete('/:id', async (req, res) => {
  try {
    const template = await BlogTemplate.findById(req.params.id);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    await template.deleteOne();
    res.json({ success: true, message: 'Template deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
