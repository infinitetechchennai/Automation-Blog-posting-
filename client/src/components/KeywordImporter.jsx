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
    <div className="max-w-6xl mx-auto space-y-5 pb-12">

      {/* Sleek Dark-Slate Command Header */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 text-white p-6 shadow-lg border border-slate-800">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#008080]/30 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-20 w-56 h-56 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#008080] flex items-center justify-center shadow-md shrink-0 ring-1 ring-white/15">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight text-white">Bulk Keyword Importer &amp; Scheduler</h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#008080]/30 text-teal-200 border border-teal-400/30">
                  Auto-Pipeline
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
                Paste SEO keywords, auto-match or create WordPress categories, and drip-publish across India &amp; USA peak hours.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-slate-800/90 border border-slate-700/80 text-center min-w-[88px]">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Keywords</div>
              <div className="text-base font-extrabold text-white leading-tight mt-0.5">{parsedKeywords.length}</div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-slate-800/90 border border-slate-700/80 text-center min-w-[106px]">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Est. Words</div>
              <div className="text-base font-extrabold text-teal-300 leading-tight mt-0.5">~{estimatedWords.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 shadow-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {sites.length === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900 shadow-xs">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-amber-600 shrink-0" />
            <span>No WordPress site connected yet. Connect your site first to import and sync categories.</span>
          </div>
          <button
            onClick={onNavigateSites}
            className="px-3.5 py-1.5 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-700 transition cursor-pointer"
          >
            Connect Site
          </button>
        </div>
      )}

      {/* Publishing Destination Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Site */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs hover:border-teal-300 transition">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200/80 flex items-center justify-center text-[#008080]">
              <Globe className="w-3.5 h-3.5" />
            </div>
            <label className="text-xs font-bold text-slate-800 tracking-tight">Target WordPress Site</label>
          </div>
          <select
            value={selectedSiteId}
            onChange={(e) => {
              setSelectedSiteId(e.target.value);
              setSelectedCategoryId('auto');
            }}
            className="w-full px-3 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080] text-slate-800 font-medium transition"
          >
            {sites.map(site => (
              <option key={site._id} value={site._id}>
                {site.name} ({site.wpUrl})
              </option>
            ))}
          </select>
        </div>

        {/* Category */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs hover:border-teal-300 transition">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200/80 flex items-center justify-center text-[#008080]">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <label className="text-xs font-bold text-slate-800 tracking-tight">WordPress Category</label>
            </div>
            {selectedSiteId && (
              <button
                type="button"
                onClick={() => setShowNewCategoryInput(prev => !prev)}
                className="text-[11px] font-semibold text-[#008080] hover:text-white bg-teal-50 hover:bg-[#008080] px-2.5 py-0.5 rounded-full border border-teal-200 flex items-center gap-0.5 transition cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>New</span>
              </button>
            )}
          </div>
          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080] text-slate-800 font-medium transition"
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
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs hover:border-teal-300 transition">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200/80 flex items-center justify-center text-[#008080]">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <label className="text-xs font-bold text-slate-800 tracking-tight">Article Blueprint</label>
          </div>
          <select
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080] text-slate-800 font-medium transition"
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
        <div className="px-4 py-3 bg-white border border-teal-300 rounded-2xl flex items-center gap-2 shadow-xs">
          <Layers className="w-4 h-4 text-[#008080] shrink-0" />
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
            placeholder="Enter new WordPress category name..."
            className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080] text-slate-800"
            disabled={isCreatingCategory}
            autoFocus
          />
          <button
            type="button"
            onClick={handleCreateCategory}
            disabled={isCreatingCategory || !newCategoryName.trim()}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#008080] hover:bg-[#006666] text-white rounded-lg disabled:opacity-50 transition flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {isCreatingCategory ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Create Category'}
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

      {/* Keyword Editor Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#008080]" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Target SEO Keywords</span>
            <span className="text-[11px] text-slate-500">One keyword per line</span>
          </div>
          <div className="flex items-center gap-2">
            {keywordText.trim() && (
              <button
                type="button"
                onClick={() => {
                  setKeywordText('');
                  setCustomPostTimings({});
                }}
                className="text-xs text-slate-500 hover:text-rose-600 font-semibold px-2.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={handleLoadSampleKeywords}
              className="text-xs text-[#008080] hover:text-white bg-teal-50 hover:bg-[#008080] border border-teal-200 font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer"
            >
              + Load 5 Sample Keywords
            </button>
          </div>
        </div>

        <textarea
          rows={6}
          value={keywordText}
          onChange={(e) => {
            setKeywordText(e.target.value);
            setCustomPostTimings({});
          }}
          placeholder={`best crm software for startups\nenterprise cloud security migration checklist\nhow to build custom shopify apps\npython vs nodejs for high concurrency backends`}
          className="w-full p-5 text-xs font-mono text-slate-800 focus:outline-none bg-white leading-relaxed resize-y border-0"
        />

        {/* Prominent Action Footer */}
        <div className="px-5 py-3.5 bg-slate-50/90 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-600 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-[#008080] shrink-0" />
            <span>
              {selectedCategoryId === 'auto'
                ? 'Smart Category Mode: Auto-matches or creates a WordPress category per keyword.'
                : 'Tip: Paste directly from Google Sheets, Ahrefs, or SEMrush.'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleImport(false)}
              disabled={isSubmitting || parsedKeywords.length === 0}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition flex items-center gap-1.5 disabled:opacity-45 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500" />
              <span>Add to Queue Only ({parsedKeywords.length})</span>
            </button>

            <button
              type="button"
              onClick={() => handleImport(true)}
              disabled={isSubmitting || parsedKeywords.length === 0}
              className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#006666] to-[#008080] hover:from-[#005555] hover:to-[#006b6b] rounded-xl transition flex items-center gap-1.5 disabled:opacity-45 cursor-pointer shadow-sm"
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
                      ? `Generate & Auto-Schedule (${parsedKeywords.length})`
                      : `Generate All Now (${parsedKeywords.length})`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ================= AUTO-SCHEDULE DRIP SETTINGS SECTION (FULL WIDTH) ================= */}
      {parsedKeywords.length > 0 && (
        <div className="border border-slate-200 bg-white rounded-2xl p-5 space-y-5 shadow-xs">
            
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
        )}

    </div>
  );
}
