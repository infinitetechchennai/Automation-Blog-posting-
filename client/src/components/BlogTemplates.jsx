import React, { useState } from 'react';
import {
  BookTemplate,
  Plus,
  Edit3,
  Trash2,
  Check,
  Sparkles,
  X,
  FileCode,
  Sliders,
  HelpCircle,
  AlertCircle,
  Eye,
  Layers,
  Award,
  Zap,
  BarChart3,
  ListOrdered
} from 'lucide-react';

export default function BlogTemplates({ templates, onSaveTemplate, onDeleteTemplate }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showDesignModal, setShowDesignModal] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [targetWordCount, setTargetWordCount] = useState(5000);
  const [includeFaq, setIncludeFaq] = useState(true);
  const [error, setError] = useState(null);

  const resetForm = () => {
    setName('');
    setSystemPrompt('');
    setTargetWordCount(5000);
    setIncludeFaq(true);
    setEditingId(null);
    setIsEditing(false);
    setError(null);
  };

  const handleStartCreate = () => {
    resetForm();
    setIsEditing(true);
  };

  const handleStartEdit = (template) => {
    setEditingId(template._id);
    setName(template.name);
    setSystemPrompt(template.systemPrompt);
    setTargetWordCount(template.targetWordCount || 5000);
    setIncludeFaq(template.includeFaq !== undefined ? template.includeFaq : true);
    setIsEditing(true);
    setError(null);
  };

  const handleLoadPreset = (type) => {
    if (type === '5000-pillar') {
      setName('Executive Architecture Whitepaper & Buyer Guide (5,000 Words)');
      setTargetWordCount(5000);
      setIncludeFaq(true);
      setSystemPrompt(`Write an exhaustive, authoritative, 100% original 5,000-word technical pillar post.
Requirements:
1. Dynamic, unique, non-formulaic H2 and H3 headings tailored specifically to the keyword domain.
2. Embedded Executive Architecture Summary Card with strategic directives and key takeaways.
3. Interactive Jump-Link Table of Contents covering all 12-14 sections.
4. 3 Performance KPI Metric Cards (<50ms Latency, 99.99% Availability, 45% TCO Savings).
5. In-body responsive figure image with keyword alt text and captions.
6. Modern comparison tables with dark slate headers (#0f172a), clean borders, and badge pills.
7. 10 exhaustive FAQs formatted as elevated Q1-Q10 cards with bold direct answers first.
8. Executive Consultation CTA Banner at the end.`);
    } else if (type === 'saas-matrix') {
      setName('Enterprise SaaS Comparison Matrix & TCO Model (3,500 Words)');
      setTargetWordCount(3500);
      setIncludeFaq(true);
      setSystemPrompt(`Write a high-converting enterprise comparison matrix and technical evaluation.
Requirements:
1. Executive summary of architectural criteria and buyer personas.
2. Detailed breakdown of top solutions with Pros & Cons formatted as structured lists.
3. Full comparison table evaluating features, pricing tiers, API latency, and best enterprise fits.
4. 3-Year TCO financial breakdown contrasting commercial SaaS vs. self-hosted engines.
5. In-depth FAQ section with 8 buyer questions and direct technical answers.`);
    } else if (type === 'deep-dive') {
      setName('Engineering Deep Dive & Code Blueprint (4,000 Words)');
      setTargetWordCount(4000);
      setIncludeFaq(true);
      setSystemPrompt(`Write an in-depth engineering blueprint and implementation guide.
Requirements:
1. High-level architecture topology and protocol breakdown (REST, gRPC, WebSockets).
2. Prerequisites, system dependencies, and environment configurations.
3. Step-by-step phased engineering roadmap with architecture pro-tips and production warning callouts.
4. Observability and error-budget guidelines adhering to DORA metrics.
5. 8 technical troubleshooting FAQs.`);
    } else if (type === 'roi-playbook') {
      setName('Strategic Industry Benchmark & ROI Playbook (5,000 Words)');
      setTargetWordCount(5000);
      setIncludeFaq(true);
      setSystemPrompt(`Write a C-Suite executive ROI playbook and strategic benchmark.
Requirements:
1. Macro industry trends, regulatory mandates (SOC 2, ISO, GDPR), and executive priorities.
2. 5-year Capex/Opex expenditure analysis and cost-reduction opportunities.
3. Vendor evaluation scorecard with 5 weighted criteria.
4. Actionable 90-day organizational rollout plan.
5. 10 executive-level FAQs addressing ROI, risk mitigation, and IP ownership.`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !systemPrompt.trim()) {
      setError('Template name and system prompt instructions are required.');
      return;
    }

    try {
      await onSaveTemplate({
        id: editingId,
        name: name.trim(),
        systemPrompt: systemPrompt.trim(),
        targetWordCount: Number(targetWordCount),
        includeFaq
      });
      resetForm();
    } catch (err) {
      setError(err.message || 'Failed to save template');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Blog Structure Templates</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Define custom AI prompt architectures, HTML heading structures, word counts, and FAQ rules.
          </p>
        </div>
        {!isEditing && (
          <button
            onClick={handleStartCreate}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-xl transition shadow-2xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Template</span>
          </button>
        )}
      </div>

      {/* Editor Modal / Card */}
      {isEditing && (
        <div className="bg-white rounded-2xl border border-teal-200 shadow-md p-6 animate-in fade-in space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookTemplate className="w-4 h-4 text-teal-600" />
              <span>{editingId ? 'Edit Blog Template' : 'Create New Blog Template'}</span>
            </h3>
            <button
              onClick={resetForm}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Load Design Preset:</span>
            <button
              type="button"
              onClick={() => handleLoadPreset('5000-pillar')}
              className="px-2.5 py-1 text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-semibold rounded-lg border border-indigo-200 transition flex items-center gap-1"
            >
              <span>🏆 Executive Whitepaper (5,000w)</span>
            </button>
            <button
              type="button"
              onClick={() => handleLoadPreset('saas-matrix')}
              className="px-2.5 py-1 text-xs bg-teal-50 hover:bg-teal-100 text-teal-800 font-semibold rounded-lg border border-teal-200 transition flex items-center gap-1"
            >
              <span>⚡ Enterprise SaaS Matrix (3,500w)</span>
            </button>
            <button
              type="button"
              onClick={() => handleLoadPreset('deep-dive')}
              className="px-2.5 py-1 text-xs bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold rounded-lg border border-blue-200 transition flex items-center gap-1"
            >
              <span>🛠️ Engineering Deep Dive (4,000w)</span>
            </button>
            <button
              type="button"
              onClick={() => handleLoadPreset('roi-playbook')}
              className="px-2.5 py-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg border border-emerald-200 transition flex items-center gap-1"
            >
              <span>📊 Strategic ROI Playbook (5,000w)</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Template Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. SaaS Comparison & Review Guide"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Target Word Count
                </label>
                <input
                  type="number"
                  min={500}
                  max={10000}
                  step={100}
                  value={targetWordCount}
                  onChange={(e) => setTargetWordCount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900 font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                AI System Prompt & HTML Formatting Rules
              </label>
              <textarea
                rows={7}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Write an authoritative long-form article formatted with clean <h2> and <h3> tags..."
                className="w-full p-3.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                The Gemini model will receive this prompt alongside the target keyword to structure headings, depth, and tone.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="includeFaq"
                checked={includeFaq}
                onChange={(e) => setIncludeFaq(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
              />
              <label htmlFor="includeFaq" className="text-xs text-slate-700 cursor-pointer font-medium">
                Include structured <strong>Frequently Asked Questions (FAQ)</strong> section in generated articles
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-xl transition shadow-xs"
              >
                {editingId ? 'Update Template' : 'Save Template'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modern Minimalist Layout Design Banner */}
      <div className="bg-slate-900 rounded-2xl p-5 text-white shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-zinc-800 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-zinc-700 uppercase tracking-wider">
                Linear / Vercel Aesthetic
              </span>
              <span className="text-xs text-zinc-400 font-semibold">Modern Minimalist Tech Post Layout</span>
            </div>
            <h3 className="text-base font-bold text-white tracking-tight">
              Ultra-Clean Editorial Design Engine
            </h3>
            <p className="text-xs text-zinc-300 mt-1 max-w-2xl leading-relaxed">
              Every post is formatted with clean minimalist inline styling:
              Technical Overview card, Minimalist Jump-Link TOC, 3 Crisp KPI Stat Cards, Clean Spec Tables, Elevated FAQ Cards (Q1–Q10), and Monochrome Technical Consultation CTA.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowDesignModal(true)}
            className="px-4 py-2 text-xs font-semibold text-zinc-900 bg-white hover:bg-zinc-100 active:bg-zinc-200 rounded-xl transition shadow-xs shrink-0 flex items-center gap-1.5 border border-zinc-200"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Minimalist Layout</span>
          </button>
        </div>

        {/* Feature Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-zinc-300">
          <span className="flex items-center gap-1 bg-zinc-800/80 px-2 py-0.5 rounded-md border border-zinc-700/60">
            Technical Overview Card
          </span>
          <span className="flex items-center gap-1 bg-zinc-800/80 px-2 py-0.5 rounded-md border border-zinc-700/60">
            Minimalist Jump-Link TOC
          </span>
          <span className="flex items-center gap-1 bg-zinc-800/80 px-2 py-0.5 rounded-md border border-zinc-700/60">
            3 Metric Stat Cards
          </span>
          <span className="flex items-center gap-1 bg-zinc-800/80 px-2 py-0.5 rounded-md border border-zinc-700/60">
            Clean Specification Tables
          </span>
          <span className="flex items-center gap-1 bg-zinc-800/80 px-2 py-0.5 rounded-md border border-zinc-700/60">
            10 Minimalist FAQ Cards (Q1..Q10)
          </span>
          <span className="flex items-center gap-1 bg-zinc-800/80 px-2 py-0.5 rounded-md border border-zinc-700/60">
            Monochrome Consultation CTA
          </span>
        </div>
      </div>

      {/* Templates Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map(tmpl => (
          <div
            key={tmpl._id}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 hover:border-slate-300 transition flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span>{tmpl.name}</span>
                    {tmpl.isDefault && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-teal-50 text-teal-700 border border-teal-200 uppercase">
                        Default
                      </span>
                    )}
                  </h4>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleStartEdit(tmpl)}
                    className="p-1.5 text-slate-400 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition"
                    title="Edit Template"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {!tmpl.isDefault && (
                    <button
                      onClick={() => onDeleteTemplate(tmpl._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete Template"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  ~{tmpl.targetWordCount || 1200} words
                </span>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${tmpl.includeFaq ? 'bg-teal-50 text-teal-800 border border-teal-100' : 'bg-slate-100 text-slate-500'
                  }`}>
                  {tmpl.includeFaq ? '10 FAQ Cards' : 'No FAQ'}
                </span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  Executive Layout
                </span>
              </div>

              <p className="text-xs text-slate-600 line-clamp-4 font-mono bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                {tmpl.systemPrompt}
              </p>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100">
              <span>Created {new Date(tmpl.createdAt).toLocaleDateString()}</span>
              <button
                onClick={() => handleStartEdit(tmpl)}
                className="text-teal-700 font-semibold hover:underline"
              >
                Customize Structure &rarr;
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Layout Preview Modal */}
      {showDesignModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-zinc-200 overflow-hidden font-sans">
            {/* Modal Header */}
            <div className="p-4 px-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <h3 className="font-bold text-zinc-900 text-sm">
                  Linear / Vercel Modern Minimalist Layout Preview
                </h3>
              </div>
              <button
                onClick={() => setShowDesignModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6 text-sm text-zinc-700">
              <div className="text-xs text-zinc-500 bg-zinc-50 border border-zinc-200 rounded-lg p-3">
                ℹ️ <strong>Ultra-Clean Typography & Styling:</strong> Uses subtle 1px zinc borders (`#e4e4e7`), Inter Regular (`font-weight: 400`), crisp monochrome badges, and generous spacing compatible with any WordPress theme.
              </div>

              {/* 1. Technical Overview Card Demo */}
              <div className="border border-zinc-200 rounded-lg p-5 bg-[#fafafa] shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-semibold tracking-wider bg-zinc-900 text-white px-2.5 py-0.5 rounded">
                    TECHNICAL OVERVIEW
                  </span>
                  <span className="text-xs text-zinc-500">22 min read &bull; Architecture Spec</span>
                </div>
                <p className="text-xs text-zinc-700 mb-3">
                  <strong className="text-zinc-900">Strategic Directive:</strong> An objective benchmark of modern architecture, production latency budgets, and total cost of ownership models.
                </p>
                <div className="bg-white border border-zinc-200 rounded-md p-3 text-xs space-y-1 text-zinc-600">
                  <div className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Key Takeaways</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    <li><strong>Latency Budget:</strong> Sub-50ms P99 SLA required for high-throughput flows.</li>
                    <li><strong>TCO Efficiency:</strong> Custom-tailored architectures yield up to 45% TCO reduction.</li>
                    <li><strong>Decoupled Resilience:</strong> Asynchronous event queues prevent cascading microservice outages.</li>
                  </ul>
                </div>
              </div>

              {/* 2. Minimalist TOC Demo */}
              <div className="border border-zinc-200 rounded-lg p-4 bg-[#fafafa]">
                <div className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-2">
                  ON THIS PAGE
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-zinc-900">
                  <div><span className="text-zinc-400 font-mono">01</span> &nbsp; Architectural Overview & Paradigms</div>
                  <div><span className="text-zinc-400 font-mono">02</span> &nbsp; Core Decoupled Foundations</div>
                  <div><span className="text-zinc-400 font-mono">03</span> &nbsp; Technical Evaluation Scorecard</div>
                  <div><span className="text-zinc-400 font-mono">04</span> &nbsp; Deployment Patterns Compared</div>
                  <div><span className="text-zinc-400 font-mono">05</span> &nbsp; Frequently Asked Questions (10 FAQs)</div>
                  <div><span className="text-zinc-400 font-mono">06</span> &nbsp; Technical Consultation Discovery</div>
                </div>
              </div>

              {/* 3. Metric Stat Cards Demo */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-zinc-200 rounded-lg p-3.5 shadow-2xs">
                  <div className="text-2xl font-bold text-zinc-900 tracking-tight">&lt; 50ms</div>
                  <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mt-1">P99 Edge Latency</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">Optimized ingress & caching</div>
                </div>
                <div className="bg-white border border-zinc-200 rounded-lg p-3.5 shadow-2xs">
                  <div className="text-2xl font-bold text-zinc-900 tracking-tight">99.99%</div>
                  <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mt-1">Availability Target</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">Multi-region redundancy</div>
                </div>
                <div className="bg-white border border-zinc-200 rounded-lg p-3.5 shadow-2xs">
                  <div className="text-2xl font-bold text-zinc-900 tracking-tight">45%</div>
                  <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mt-1">3-Year TCO Savings</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">Eliminated vendor markup</div>
                </div>
              </div>

              {/* 4. Specification Table Demo */}
              <div className="overflow-hidden border border-zinc-200 rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-zinc-50 text-zinc-900 border-b border-zinc-200">
                      <th className="p-2.5 text-left font-semibold uppercase tracking-wider text-[11px]">Dimension</th>
                      <th className="p-2.5 text-left font-semibold uppercase tracking-wider text-[11px]">Commercial SaaS</th>
                      <th className="p-2.5 text-left font-semibold uppercase tracking-wider text-[11px]">Custom Architecture</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white">
                    <tr>
                      <td className="p-2.5 font-medium text-zinc-900">P99 Latency Profile</td>
                      <td className="p-2.5 text-zinc-600">120ms - 350ms (Vendor Queued)</td>
                      <td className="p-2.5 font-medium text-emerald-700">&lt; 25ms (Dedicated VPC)</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-medium text-zinc-900">3-Year TCO</td>
                      <td className="p-2.5 text-zinc-600">$734,000 (Per-Seat Licensing)</td>
                      <td className="p-2.5 font-medium text-emerald-700">$404,000 (45% Net Savings)</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 5. Clean FAQ Card Demo */}
              <div className="border border-zinc-200 rounded-lg p-4 bg-white shadow-2xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-zinc-100 text-zinc-600 text-[10px] font-bold px-1.5 py-0.5 rounded border border-zinc-200">Q1</span>
                  <h4 className="font-semibold text-zinc-900 text-xs">What is the most critical metric when evaluating enterprise architecture?</h4>
                </div>
                <div className="pl-6 text-xs text-zinc-600">
                  <p><strong>End-to-end P99 response latency and error rate under sustained peak concurrency are the definitive measures.</strong> Monitoring median response times masks micro-outages.</p>
                </div>
              </div>

              {/* 6. Monochrome Consultation CTA Demo */}
              <div className="bg-zinc-950 text-white rounded-lg p-6 text-center space-y-2 border border-zinc-800">
                <span className="bg-zinc-800 text-zinc-300 text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-zinc-700">
                  TECHNICAL CONSULTATION
                </span>
                <h4 className="text-base font-bold text-white">Ready to Scale Your Architecture?</h4>
                <p className="text-xs text-zinc-400 max-w-lg mx-auto">
                  Connect with our senior engineering team to audit your latency budgets and build a resilient foundation.
                </p>
                <div className="pt-2">
                  <span className="inline-block bg-white text-zinc-950 text-xs font-semibold px-4 py-2 rounded-md">
                    Schedule an Engineering Session &rarr;
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-zinc-100 flex items-center justify-end bg-zinc-50">
              <button
                onClick={() => setShowDesignModal(false)}
                className="px-4 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
