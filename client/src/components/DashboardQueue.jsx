import React, { useState } from 'react';
import { 
  Sparkles, 
  CalendarClock, 
  Search, 
  Filter, 
  Plus, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Play, 
  Trash2, 
  ExternalLink, 
  Eye, 
  RefreshCw, 
  Loader2, 
  Send,
  Layers,
  ArrowUpDown,
  Edit2,
  Calendar,
  X
} from 'lucide-react';
import { formatDualTime } from '../utils/timetableScheduler';

export default function DashboardQueue({ 
  jobs, 
  stats, 
  sites, 
  selectedSiteFilter, 
  setSelectedSiteFilter, 
  statusFilter, 
  setStatusFilter, 
  searchQuery, 
  setSearchQuery, 
  onRefresh, 
  onOpenPreview, 
  onGenerateSingle, 
  onGenerateAll, 
  onDeleteJob, 
  onScheduleJob,
  onOpenBulkScheduler, 
  onNavigateImporter 
}) {
  const [selectedJobIds, setSelectedJobIds] = useState([]);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [generatingSingleId, setGeneratingSingleId] = useState(null);

  // Quick Schedule modal state
  const [quickScheduleJob, setQuickScheduleJob] = useState(null);
  const [quickScheduleTime, setQuickScheduleTime] = useState('');
  const [isQuickScheduling, setIsQuickScheduling] = useState(false);

  // Toggle selection
  const handleToggleSelect = (id) => {
    setSelectedJobIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedJobIds.length === jobs.length) {
      setSelectedJobIds([]);
    } else {
      setSelectedJobIds(jobs.map(j => j._id));
    }
  };

  const handleTriggerGenerateAll = async () => {
    setIsGeneratingAll(true);
    try {
      await onGenerateAll();
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const handleTriggerGenerateSingle = async (e, id) => {
    e.stopPropagation();
    setGeneratingSingleId(id);
    try {
      await onGenerateSingle(id);
    } finally {
      setGeneratingSingleId(null);
    }
  };

  const handleOpenQuickSchedule = (job) => {
    setQuickScheduleJob(job);
    if (job.scheduledAtUtc) {
      const d = new Date(job.scheduledAtUtc);
      const offset = d.getTimezoneOffset() * 60000;
      setQuickScheduleTime(new Date(d.getTime() - offset).toISOString().slice(0, 16));
    } else {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
      const offset = d.getTimezoneOffset() * 60000;
      setQuickScheduleTime(new Date(d.getTime() - offset).toISOString().slice(0, 16));
    }
  };

  const handleSaveQuickSchedule = async () => {
    if (!quickScheduleJob || !quickScheduleTime || !onScheduleJob) return;
    setIsQuickScheduling(true);
    try {
      const utcDate = new Date(quickScheduleTime).toISOString();
      await onScheduleJob(quickScheduleJob._id, {
        mode: 'future',
        scheduledAtUtc: utcDate
      });
      setQuickScheduleJob(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsQuickScheduling(false);
    }
  };

  const readyJobs = jobs.filter(j => j.status === 'ready_to_schedule');

  return (
    <div className="space-y-6">
      
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Content Pipeline & Post Queue</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor AI generation progress, review formatted articles, and manage WordPress schedules.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onNavigateImporter}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition shadow-2xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-teal-600" />
            <span>Import Keywords</span>
          </button>

          <button
            onClick={() => onOpenBulkScheduler(selectedJobIds.length > 0 ? jobs.filter(j => selectedJobIds.includes(j._id)) : readyJobs)}
            disabled={readyJobs.length === 0 && selectedJobIds.length === 0}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-xl transition shadow-2xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <CalendarClock className="w-3.5 h-3.5 text-teal-200" />
            <span>Auto-Drip Schedule {readyJobs.length > 0 ? `(${readyJobs.length})` : ''}</span>
          </button>
        </div>
      </div>

      {/* Pipeline Status Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button 
          onClick={() => setStatusFilter('all')} 
          className={`p-3.5 rounded-2xl border text-left transition ${
            statusFilter === 'all' ? 'bg-white border-teal-500 ring-2 ring-teal-500/10 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">All Jobs</span>
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats?.total || 0}</div>
        </button>

        <button 
          onClick={() => setStatusFilter('queued')} 
          className={`p-3.5 rounded-2xl border text-left transition ${
            statusFilter === 'queued' ? 'bg-white border-slate-700 ring-2 ring-slate-700/10 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Queued</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-bold text-slate-700">{stats?.queued || 0}</div>
        </button>

        <button 
          onClick={() => setStatusFilter('generating')} 
          className={`p-3.5 rounded-2xl border text-left transition ${
            statusFilter === 'generating' ? 'bg-white border-amber-500 ring-2 ring-amber-500/10 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Generating</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{stats?.generating || 0}</div>
        </button>

        <button 
          onClick={() => setStatusFilter('ready_to_schedule')} 
          className={`p-3.5 rounded-2xl border text-left transition ${
            statusFilter === 'ready_to_schedule' ? 'bg-white border-blue-500 ring-2 ring-blue-500/10 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Ready to Schedule</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600">{stats?.ready_to_schedule || 0}</div>
        </button>

        <button 
          onClick={() => setStatusFilter('scheduled')} 
          className={`p-3.5 rounded-2xl border text-left transition ${
            statusFilter === 'scheduled' ? 'bg-white border-teal-500 ring-2 ring-teal-500/10 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Scheduled</span>
            <CalendarClock className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-teal-700">{stats?.scheduled || 0}</div>
        </button>

        <button 
          onClick={() => setStatusFilter('published')} 
          className={`p-3.5 rounded-2xl border text-left transition ${
            statusFilter === 'published' ? 'bg-white border-emerald-500 ring-2 ring-emerald-500/10 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Published</span>
            <Send className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{stats?.published || 0}</div>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search keywords or titles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        {/* Site & Status filter controls */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <select
            value={selectedSiteFilter}
            onChange={(e) => setSelectedSiteFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="all">All WordPress Sites</option>
            {sites.map(site => (
              <option key={site._id} value={site._id}>{site.name}</option>
            ))}
          </select>

          <button
            onClick={onRefresh}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition"
            title="Refresh List"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={selectedJobIds.length === jobs.length && jobs.length > 0}
                    onChange={handleSelectAll}
                    className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                </th>
                <th className="p-3.5 font-semibold">Target Keyword & Topic</th>
                <th className="p-3.5 font-semibold">Target Site</th>
                <th className="p-3.5 font-semibold">Template</th>
                <th className="p-3.5 font-semibold">Status</th>
                <th className="p-3.5 font-semibold">Publish Schedule</th>
                <th className="p-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No articles found matching the current filters.
                  </td>
                </tr>
              ) : (
                jobs.map(job => {
                  const isSelected = selectedJobIds.includes(job._id);
                  const isCurrentGenerating = generatingSingleId === job._id;

                  return (
                    <tr 
                      key={job._id}
                      onClick={() => onOpenPreview(job)}
                      className={`hover:bg-slate-50/70 transition cursor-pointer ${
                        isSelected ? 'bg-teal-50/30' : ''
                      }`}
                    >
                      <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(job._id)}
                          className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                        />
                      </td>

                      <td className="p-3.5 font-medium text-slate-900 max-w-sm">
                        <div className="font-semibold text-slate-900 truncate">
                          {job.title || job.keyword}
                        </div>
                        {job.title && (
                          <div className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                            kw: {job.keyword}
                          </div>
                        )}
                        {job.errorLog && (
                          <div className="text-[10px] text-rose-600 font-mono truncate mt-0.5 flex items-center gap-1">
                            <AlertCircle className="w-2.5 h-2.5 shrink-0" />
                            <span>{job.errorLog}</span>
                          </div>
                        )}
                      </td>

                      <td className="p-3.5 text-slate-600">
                        {job.siteId?.name || 'Default Site'}
                      </td>

                      <td className="p-3.5 text-slate-600">
                        {job.templateId?.name || 'Default SEO'}
                      </td>

                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                          job.status === 'published' ? 'bg-emerald-100 text-emerald-800' :
                          job.status === 'scheduled' ? 'bg-teal-100 text-teal-800' :
                          job.status === 'ready_to_schedule' ? 'bg-blue-100 text-blue-800' :
                          job.status === 'generating' ? 'bg-amber-100 text-amber-800' :
                          job.status === 'failed' ? 'bg-rose-100 text-rose-800' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {job.status === 'generating' && <Loader2 className="w-3 h-3 animate-spin text-amber-600" />}
                          {job.status === 'published' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          {job.status === 'scheduled' && <CalendarClock className="w-3 h-3 text-teal-600" />}
                          {job.status.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="p-3.5 text-slate-600" onClick={(e) => e.stopPropagation()}>
                        {job.scheduledAtUtc ? (
                          <div className="flex items-center justify-between gap-2 max-w-[220px]">
                            <div>
                              <div className="font-semibold text-slate-800 text-xs flex items-center gap-1">
                                <span>🇮🇳</span>
                                <span>{formatDualTime(job.scheduledAtUtc).ist}</span>
                              </div>
                              <div className="text-[11px] font-medium text-blue-700 flex items-center gap-1 mt-0.5">
                                <span>🇺🇸</span>
                                <span>{formatDualTime(job.scheduledAtUtc).usEt}</span>
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                {new Date(job.scheduledAtUtc).toISOString().slice(0, 16).replace('T', ' ')} UTC
                              </div>
                            </div>
                            <button
                              onClick={() => handleOpenQuickSchedule(job)}
                              className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-teal-700 transition shrink-0"
                              title="Edit Schedule Timing"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : job.status === 'published' ? (
                          <span className="text-[11px] text-emerald-700 font-medium">Published Live</span>
                        ) : job.status === 'ready_to_schedule' ? (
                          <button
                            onClick={() => handleOpenQuickSchedule(job)}
                            className="px-2.5 py-1 text-[11px] bg-teal-50 text-teal-700 hover:bg-teal-100 font-semibold rounded-lg border border-teal-200 transition flex items-center gap-1"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>Schedule Post</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Not scheduled</span>
                        )}
                      </td>

                      <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {(job.status === 'queued' || job.status === 'failed') && (
                            <button
                              onClick={(e) => handleTriggerGenerateSingle(e, job._id)}
                              disabled={isCurrentGenerating}
                              className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg transition border border-teal-200"
                              title="Generate Content Now"
                            >
                              {isCurrentGenerating ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}

                          <button
                            onClick={() => onOpenPreview(job)}
                            className="p-1.5 text-slate-600 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition"
                            title="Preview, Edit & Schedule"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {job.wpLiveUrl && (
                            <a
                              href={job.wpLiveUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition"
                              title="Open on WordPress"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            onClick={() => onDeleteJob(job._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Post"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= QUICK SCHEDULE MODAL ================= */}
      {quickScheduleJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">Edit WordPress Schedule</h3>
              </div>
              <button
                onClick={() => setQuickScheduleJob(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <span className="text-xs text-slate-500 block mb-0.5">Article Topic:</span>
              <p className="text-xs font-semibold text-slate-800 line-clamp-2">
                {quickScheduleJob.title || quickScheduleJob.keyword}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Target Publication Date & Time (Local)
              </label>
              <input
                type="datetime-local"
                value={quickScheduleTime}
                onChange={(e) => setQuickScheduleTime(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Will sync directly to WordPress scheduled status in UTC.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setQuickScheduleJob(null)}
                disabled={isQuickScheduling}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveQuickSchedule}
                disabled={isQuickScheduling || !quickScheduleTime}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {isQuickScheduling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Updating WP...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Save & Sync Schedule</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
