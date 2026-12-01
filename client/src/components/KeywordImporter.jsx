import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Sparkles, 
  Plus, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Globe,
  CalendarClock, 
  Clock, 
  Calendar, 
  Sliders, 
  ChevronDown, 
  Edit2
} from 'lucide-react';
import WeeklyTimetableSelector from './WeeklyTimetableSelector';
import { formatDualTime } from '../utils/timetableScheduler';
import { sitesApi } from '../services/api';

export default function KeywordImporter({ sites, templates, onImportSuccess, onNavigateSites, onSiteCategoriesUpdated }) {
  const [keywordText, setKeywordText] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState(sites[0]?._id || '');
  const [selectedCategoryId, setSelectedCategoryId] = useState('auto');
  const [selectedTemplateId, setSelectedTemplateId] = useState(templates[0]?._id || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Inline WordPress Category Creation
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed || !selectedSiteId) return;
    setIsCreatingCategory(true);
    setError(null);
    try {
      const res = await sitesApi.createCategory(selectedSiteId, trimmed);
      if (onSiteCategoriesUpdated && res.data?.categories) {
        onSiteCategoriesUpdated(selectedSiteId, res.data.categories);
      }
      if (res.data?.category?.id) {
        setSelectedCategoryId(String(res.data.category.id));
      }
      setNewCategoryName('');
      setShowNewCategoryInput(false);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setIsCreatingCategory(false);
    }
  };

  // Auto-Drip Scheduling States
  const [enableAutoSchedule, setEnableAutoSchedule] = useState(true);
  
  // Default start time: tomorrow at 09:00 AM local time
  const getDefaultStartDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
  };

  const [startDateTime, setStartDateTime] = useState(getDefaultStartDate());
  const [calculatedSlots, setCalculatedSlots] = useState([]);
  const [customPostTimings, setCustomPostTimings] = useState({}); // { [index]: "YYYY-MM-DDTHH:mm" }

  // Synchronize when sites or templates load
  useEffect(() => {
    if (!selectedSiteId && sites.length > 0) {
      setSelectedSiteId(sites[0]._id);
    }
  }, [sites, selectedSiteId]);

  useEffect(() => {
    if (!selectedTemplateId && templates.length > 0) {
      const defaultTpl = templates.find(t => t.isDefault) || templates[0];
      setSelectedTemplateId(defaultTpl._id);
    }
  }, [templates, selectedTemplateId]);

  // Selected site object
  const activeSite = sites.find(s => s._id === selectedSiteId) || sites[0];
  const activeCategories = activeSite?.categories || [];

  // Selected template object
  const activeTemplate = templates.find(t => t._id === selectedTemplateId) || templates[0];

  // Parse keyword lines
  const parsedKeywords = keywordText
    .split('\n')
    .map(k => k.trim())
    .filter(k => k.length > 0);

  const estimatedWords = parsedKeywords.length * (activeTemplate?.targetWordCount || 1200);

  // Compute calculated schedule for each keyword index
  const getSlotDateTime = (index) => {
    if (customPostTimings[index]) {
      return customPostTimings[index];
    }
    if (calculatedSlots[index]?.localIso) {
      return calculatedSlots[index].localIso;
    }
    const base = new Date(startDateTime);
    if (isNaN(base.getTime())) return startDateTime;
    const intervalMs = 24 * 3600 * 1000;
    const slotDate = new Date(base.getTime() + (index * intervalMs));
    const offset = slotDate.getTimezoneOffset() * 60000;
    return new Date(slotDate.getTime() - offset).toISOString().slice(0, 16);
  };

  // Handle custom timing change for a single post row
  const handleCustomTimingChange = (index, value) => {
    setCustomPostTimings(prev => ({
      ...prev,
      [index]: value
    }));
  };

  // Load sample starter keywords
  const handleLoadSampleKeywords = () => {
    const samples = [
      'best crm software for startups',
      'enterprise cloud security migration checklist',
      'how to build custom shopify apps',
      'python vs nodejs for high concurrency backends',
      'ai calling agent development guide'
    ];
    setKeywordText(samples.join('\n'));
  };

  const handleImport = async (generateNow = false) => {
    if (!selectedSiteId) {
      setError('Please select or connect a WordPress site first.');
      return;
    }
    if (!selectedTemplateId) {
      setError('Please select a Blog Structure Template.');
      return;
    }
    if (parsedKeywords.length === 0) {
      setError('Please enter at least one keyword (one per line).');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      // Build schedule plan if auto-schedule is enabled
      let scheduleConfig = null;
      if (enableAutoSchedule && generateNow) {
        const schedules = parsedKeywords.map((kw, i) => {
          const localIso = getSlotDateTime(i);
          const utcDate = new Date(localIso);
          return {
            keyword: kw,
            scheduledAtUtc: !isNaN(utcDate.getTime()) ? utcDate.toISOString() : new Date().toISOString()
          };
        });

        scheduleConfig = {
          enabled: true,
          schedules
        };
      }

      await onImportSuccess({
        keywords: parsedKeywords,
        siteId: selectedSiteId,
        templateId: selectedTemplateId,
        categoryId: selectedCategoryId === 'auto' ? 'auto' : (selectedCategoryId ? Number(selectedCategoryId) : null),
        autoMatchCategory: selectedCategoryId === 'auto',
        generateNow,
        scheduleConfig
      });
      setKeywordText('');
      setCustomPostTimings({});
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">

      {/* Clean Minimalist Linear/Vercel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Bulk Keyword Importer</h2>
            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/80">
              AI Pipeline
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Import SEO keywords, auto-assign WordPress categories, and schedule articles.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium shadow-2xs">
            {parsedKeywords.length} {parsedKeywords.length === 1 ? 'keyword' : 'keywords'}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-500 font-medium shadow-2xs">
            ~{estimatedWords.toLocaleString()} words
          </span>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {sites.length === 0 && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-amber-600 shrink-0" />
            <span>No WordPress site connected yet. Connect your site first to import and sync categories.</span>
          </div>
          <button
            onClick={onNavigateSites}
            className="px-3 py-1.5 bg-amber-600 text-white font-medium rounded-lg hover:bg-amber-700 transition cursor-pointer"
          >
            Connect Site
          </button>
        </div>
      )}

      {/* Linear-Style Segmented Configuration Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* Site */}
          <div className="p-4">
            <label className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>WordPress Site</span>
            </label>
            <select
              value={selectedSiteId}
              onChange={(e) => {
                setSelectedSiteId(e.target.value);
                setSelectedCategoryId('auto');
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50/60 hover:bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 text-slate-800 font-medium transition"
            >
              {sites.map(site => (
                <option key={site._id} value={site._id}>
                  {site.name} ({site.wpUrl})
                </option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-medium text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>Category</span>
              </label>
              {selectedSiteId && (
                <button
                  type="button"
                  onClick={() => setShowNewCategoryInput(prev => !prev)}
                  className="text-[11px] font-medium text-[#008080] hover:text-[#006666] flex items-center gap-0.5 transition cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </button>
              )}
            </div>
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50/60 hover:bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 text-slate-800 font-medium transition"
            >
              <option value="auto">✨ Auto-Match / Create per Keyword</option>
              <option value="">Default / Uncategorized</option>
              {activeCategories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {String(cat.name || '').replace(/&amp;/g, '&')}
                </option>
              ))}
            </select>
          </div>

          {/* Template */}
          <div className="p-4">
            <label className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-slate-400" />
              <span>Article Template</span>
            </label>
            <select
              value={selectedTemplateId}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50/60 hover:bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 text-slate-800 font-medium transition"
            >
              {templates.map(tmpl => (
                <option key={tmpl._id} value={tmpl._id}>
                  {tmpl.name} (~{tmpl.targetWordCount} words)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Inline New Category Drawer (when clicked) */}
        {showNewCategoryInput && (
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateCategory();
                }
              }}
              placeholder="New WordPress category name..."
              className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008080]/20 focus:border-[#008080] text-slate-800"
              disabled={isCreatingCategory}
              autoFocus
            />
            <button
              type="button"
              onClick={handleCreateCategory}
              disabled={isCreatingCategory || !newCategoryName.trim()}
              className="px-3 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg disabled:opacity-50 transition flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {isCreatingCategory ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => setShowNewCategoryInput(false)}
              className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 rounded-lg transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Minimalist Keyword Input Card */}
      <div className="bg-white rounded-xl border border-slate-200 border-t-2 border-t-[#008080] shadow-xs overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-xs font-semibold text-slate-700">Keywords</span>
            <span className="text-[11px] text-slate-400">One per line</span>
          </div>
          <div className="flex items-center gap-2">
            {keywordText.trim() && (
              <button
                type="button"
                onClick={() => {
                  setKeywordText('');
                  setCustomPostTimings({});
                }}
                className="text-xs text-slate-500 hover:text-rose-600 font-medium px-2 py-1 rounded-md hover:bg-rose-50 transition cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={handleLoadSampleKeywords}
              className="text-xs text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 font-medium px-2.5 py-1 rounded-md transition cursor-pointer shadow-2xs"
            >
              Load 5 samples
            </button>
          </div>
        </div>

        <textarea
          rows={7}
          value={keywordText}
          onChange={(e) => {
            setKeywordText(e.target.value);
            setCustomPostTimings({});
          }}
          placeholder={`best crm software for startups\nenterprise cloud security migration checklist\nhow to build custom shopify apps\npython vs nodejs for high concurrency backends`}
          className="w-full p-4 text-xs font-mono text-slate-800 focus:outline-none bg-white leading-relaxed resize-y border-0"
        />

        {/* Crisp Footer Bar inside Keyword Card */}
        <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500">
            {selectedCategoryId === 'auto'
              ? 'Smart Category Mode active — matches or creates a WordPress category per keyword.'
              : 'Tip: Paste directly from Google Sheets, Ahrefs, or SEMrush.'}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleImport(false)}
              disabled={isSubmitting || parsedKeywords.length === 0}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition flex items-center gap-1.5 disabled:opacity-45 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500" />
              <span>Queue Only ({parsedKeywords.length})</span>
            </button>

            <button
              type="button"
              onClick={() => handleImport(true)}
              disabled={isSubmitting || parsedKeywords.length === 0}
              className="px-4 py-2 text-xs font-medium text-white bg-[#008080] hover:bg-[#006666] rounded-lg transition flex items-center gap-1.5 disabled:opacity-45 cursor-pointer shadow-2xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Launching...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-teal-200" />
                  <span>
                    {enableAutoSchedule && parsedKeywords.length > 0
                      ? `Generate & Schedule (${parsedKeywords.length})`
                      : `Generate All (${parsedKeywords.length})`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ================= AUTO-SCHEDULE DRIP SETTINGS SECTION (FULL WIDTH) ================= */}
      {parsedKeywords.length > 0 ? (
        <div className="border border-slate-200 bg-white rounded-xl p-5 space-y-5 shadow-xs">
            
            {/* Toggle Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center shadow-xs">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Automatic WordPress Drip Scheduler</h3>
                  <p className="text-xs text-slate-500">
                    Automatically stagger post release dates on WordPress so you don't have to schedule each post manually.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={enableAutoSchedule} 
                  onChange={(e) => setEnableAutoSchedule(e.target.checked)} 
                  className="sr-only peer" 
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
              </label>
            </div>

            {enableAutoSchedule && (
              <div className="space-y-4 pt-2 border-t border-teal-100">
                
                {/* Full LinkedIn Weekly Timetable Component (Defaults to India-USA Overlap) */}
                <WeeklyTimetableSelector
                  itemCount={parsedKeywords.length}
                  startDateTime={startDateTime}
                  onStartDateTimeChange={(val) => {
                    setStartDateTime(val);
                    setCustomPostTimings({});
                  }}
                  customTimings={customPostTimings}
                  onCustomTimingChange={handleCustomTimingChange}
                  onCalculatedSlotsChange={setCalculatedSlots}
                />

                {/* Interactive Per-Post Schedule Preview Table */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-teal-600" />
                      Calculated WordPress Schedule (Click Any Time to Edit Individually)
                    </span>
                    <span className="text-[11px] text-teal-700 font-semibold bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                      {parsedKeywords.length} slots mapped to peak timetable
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto bg-white shadow-2xs">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 text-slate-600 sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="p-2.5 w-10 text-center font-semibold">#</th>
                          <th className="p-2.5 font-semibold">Keyword / Topic</th>
                          <th className="p-2.5 font-semibold">Audience Peak Slot</th>
                          <th className="p-2.5 text-right font-semibold">Scheduled Date & Time (🇮🇳 IST / 🇺🇸 US ET)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedKeywords.map((kw, idx) => {
                          const slotIso = getSlotDateTime(idx);
                          const isCustomEdited = !!customPostTimings[idx];
                          const slotMeta = calculatedSlots[idx];

                          return (
                            <tr key={idx} className="hover:bg-slate-50/80 transition">
                              <td className="p-2.5 text-center font-bold text-slate-400 text-[11px]">
                                {idx + 1}
                              </td>
                              <td className="p-2.5 font-medium text-slate-800 truncate max-w-xs">
                                {kw}
                              </td>
                              <td className="p-2.5">
                                {slotMeta ? (
                                  <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                        {slotMeta.dayName}
                                      </span>
                                      <span className="text-[11px] text-slate-500 truncate max-w-[200px]" title={slotMeta.note}>
                                        {slotMeta.note}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-teal-800 font-mono font-medium">
                                      {slotMeta.dualLabel}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-[11px]">—</span>
                                )}
                              </td>
                              <td className="p-2.5 text-right">
                                <div className="flex flex-col items-end gap-1">
                                  <div className="inline-flex items-center gap-1.5">
                                    <input
                                      type="datetime-local"
                                      value={slotIso}
                                      onChange={(e) => handleCustomTimingChange(idx, e.target.value)}
                                      className={`px-2 py-1 text-xs rounded-lg border focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono ${
                                        isCustomEdited 
                                          ? 'border-teal-500 bg-teal-50 text-teal-900 font-semibold' 
                                          : 'border-slate-200 bg-white text-slate-700'
                                      }`}
                                    />
                                    {isCustomEdited && (
                                      <span className="text-[10px] text-teal-700 font-bold px-1.5 py-0.5 bg-teal-100 rounded">
                                        Custom
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px] font-mono">
                                    <span className="text-teal-800 font-semibold">🇮🇳 {formatDualTime(slotIso).ist}</span>
                                    <span className="text-slate-300">•</span>
                                    <span className="text-blue-700 font-semibold">🇺🇸 {formatDualTime(slotIso).usEt}</span>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800">Paste SEO Keywords</h4>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Add one keyword per line from Google Sheets, Ahrefs, or SEMrush.
                </p>
              </div>
            </div>

            <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 text-[#008080] font-bold text-xs flex items-center justify-center shrink-0">
                2
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800">Smart Category &amp; AI Write</h4>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Auto-matches or creates WordPress categories and generates 5,000-word SEO articles.
                </p>
              </div>
            </div>

            <div className="bg-white/80 border border-slate-200/80 rounded-xl p-4 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 text-[#008080] font-bold text-xs flex items-center justify-center shrink-0">
                3
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800">India + USA Peak Drip</h4>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Schedules 2 posts/day: 10:00 AM IST (India) &amp; 7:30 PM IST / 9:00 AM ET (USA).
                </p>
              </div>
            </div>
          </div>
        )}

    </div>
  );
}
