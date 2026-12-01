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
      
      {/* Page Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#008080] to-teal-700 flex items-center justify-center text-white shadow-sm shrink-0 mt-0.5">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Bulk Keyword Importer &amp; Scheduler</h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Paste your SEO keywords to generate and automatically schedule structured long-form articles onto WordPress.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#008080]" />
            <span>{parsedKeywords.length} Keywords</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-teal-50/80 border border-teal-200/80 text-xs font-semibold text-[#006666]">
            ~{estimatedWords.toLocaleString()} Words
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {sites.length === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-amber-600 shrink-0" />
            <span>No WordPress site connected yet. Connect your site first to import and sync categories.</span>
          </div>
          <button
            onClick={onNavigateSites}
            className="px-3 py-1.5 bg-amber-600 text-white font-semibold rounded-xl hover:bg-amber-700 transition cursor-pointer"
          >
            Connect Site
          </button>
        </div>
      )}

      {/* Main Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        
        {/* Step 1: Destination & Template */}
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#008080] text-white text-[11px] font-bold flex items-center justify-center">1</span>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Destination &amp; Article Structure</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {/* Site Selector */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between">
              <div className="flex items-center justify-between min-h-[24px] mb-2">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#008080] shrink-0" />
                  <span>Target WordPress Site</span>
                </label>
              </div>
              <select
                value={selectedSiteId}
                onChange={(e) => {
                  setSelectedSiteId(e.target.value);
                  setSelectedCategoryId('auto');
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008080]/30 focus:border-[#008080] text-slate-800 font-medium shadow-2xs"
              >
                {sites.map(site => (
                  <option key={site._id} value={site._id}>
                    {site.name} ({site.wpUrl})
                  </option>
                ))}
              </select>
            </div>

            {/* Category Selector */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between">
              <div className="flex items-center justify-between min-h-[24px] mb-2">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#008080] shrink-0" />
                  <span>WordPress Category</span>
                </label>
                {selectedSiteId && (
                  <button
                    type="button"
                    onClick={() => setShowNewCategoryInput(prev => !prev)}
                    className="text-[11px] font-semibold text-[#008080] hover:text-[#006666] bg-teal-50 hover:bg-teal-100 px-2 py-0.5 rounded-md border border-teal-200/80 flex items-center gap-0.5 transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New</span>
                  </button>
                )}
              </div>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008080]/30 focus:border-[#008080] text-slate-800 font-medium shadow-2xs"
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

            {/* Template Selector */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between">
              <div className="flex items-center justify-between min-h-[24px] mb-2">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#008080] shrink-0" />
                  <span>Blog Structure Template</span>
                </label>
              </div>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008080]/30 focus:border-[#008080] text-slate-800 font-medium shadow-2xs"
              >
                {templates.map(tmpl => (
                  <option key={tmpl._id} value={tmpl._id}>
                    {tmpl.name} (~{tmpl.targetWordCount} words)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {showNewCategoryInput && (
            <div className="flex items-center gap-2 p-3 bg-teal-50/60 border border-teal-200/80 rounded-xl">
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
                className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-white border border-teal-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008080]/30 text-slate-800"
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

          {selectedCategoryId === 'auto' && !showNewCategoryInput && (
            <div className="flex items-center gap-2 px-3.5 py-2 bg-teal-50/70 border border-teal-200/70 rounded-xl text-[11px] text-[#006666] font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#008080] shrink-0" />
              <span>
                <strong>Smart Category Mode:</strong> Each keyword automatically matches an existing WordPress category or creates a new one if needed.
              </span>
            </div>
          )}
        </div>

        {/* Step 2: Multi-line Keyword Input */}
        <div className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#008080] text-white text-[11px] font-bold flex items-center justify-center">2</span>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Target SEO Keywords (One Keyword Per Line)</h3>
            </div>
            <div className="flex items-center gap-2">
              {keywordText.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setKeywordText('');
                    setCustomPostTimings({});
                  }}
                  className="text-xs text-slate-500 hover:text-rose-600 font-medium px-2.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleLoadSampleKeywords}
                className="text-xs text-[#008080] hover:text-[#006666] bg-teal-50 hover:bg-teal-100 border border-teal-200/80 font-semibold px-3 py-1 rounded-lg transition cursor-pointer"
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
            className="w-full p-4 text-xs font-mono text-slate-800 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/30 focus:border-[#008080] bg-slate-50/50 focus:bg-white transition leading-relaxed"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Tip: You can copy/paste directly from your Google Sheets or Ahrefs / SEMrush keyword export.
          </p>
        </div>

        {/* ================= AUTO-SCHEDULE DRIP SETTINGS SECTION ================= */}
        {parsedKeywords.length > 0 && (
          <div className="border border-teal-200/80 bg-teal-50/30 rounded-2xl p-5 space-y-5">
            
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

        {/* Dual Submit Actions */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 font-medium">
            {parsedKeywords.length > 0 ? (
              <span>
                Ready to process <strong className="text-slate-800">{parsedKeywords.length}</strong> article{parsedKeywords.length === 1 ? '' : 's'} (~{estimatedWords.toLocaleString()} words total)
              </span>
            ) : (
              <span>Enter at least 1 keyword above to unlock generation &amp; scheduling.</span>
            )}
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handleImport(false)}
              disabled={isSubmitting || parsedKeywords.length === 0}
              className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-slate-500" />
              <span>Add to Queue Only ({parsedKeywords.length})</span>
            </button>

            <button
              type="button"
              onClick={() => handleImport(true)}
              disabled={isSubmitting || parsedKeywords.length === 0}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-white bg-[#008080] hover:bg-[#006666] active:bg-[#005555] rounded-xl transition shadow-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Importing & Launching...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-teal-200" />
                <span>
                  {enableAutoSchedule && parsedKeywords.length > 0 
                    ? `Import, Generate & Auto-Schedule (${parsedKeywords.length} Posts)`
                    : `Add to Queue & Generate All Now (${parsedKeywords.length})`}
                </span>
              </>
            )}
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
