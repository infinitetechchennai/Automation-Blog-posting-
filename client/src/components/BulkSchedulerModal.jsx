import React, { useState } from 'react';
import { 
  X, 
  CalendarClock, 
  Clock, 
  Calendar,
  Sparkles, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2, 
  Loader2,
  Sliders
} from 'lucide-react';
import WeeklyTimetableSelector from './WeeklyTimetableSelector';

export default function BulkSchedulerModal({ isOpen, onClose, eligibleJobs, onComplete }) {
  if (!isOpen) return null;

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
  const [selectedIds, setSelectedIds] = useState(eligibleJobs.map(j => j._id));
  const [customJobTimings, setCustomJobTimings] = useState({}); // { [jobId]: "YYYY-MM-DDTHH:mm" }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const toggleSelectJob = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === eligibleJobs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(eligibleJobs.map(j => j._id));
    }
  };

  // Get calculated or custom slot for a specific job
  const getSlotDate = (jobId) => {
    if (customJobTimings[jobId]) {
      return customJobTimings[jobId];
    }
    const selectedIdx = selectedIds.indexOf(jobId);
    if (selectedIdx === -1) return '';
    if (calculatedSlots[selectedIdx]?.localIso) {
      return calculatedSlots[selectedIdx].localIso;
    }
    const base = new Date(startDateTime);
    if (isNaN(base.getTime())) return startDateTime;
    const intervalMs = 24 * 3600 * 1000;
    const slotDate = new Date(base.getTime() + (selectedIdx * intervalMs));
    const offset = slotDate.getTimezoneOffset() * 60000;
    return new Date(slotDate.getTime() - offset).toISOString().slice(0, 16);
  };

  const handleCustomTimingChange = (jobId, value) => {
    setCustomJobTimings(prev => ({
      ...prev,
      [jobId]: value
    }));
  };

  const handleConfirm = async () => {
    if (selectedIds.length === 0) {
      setError('Please select at least one post to schedule.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const customSchedules = selectedIds.map(id => {
        const localIso = getSlotDate(id);
        const utcDate = new Date(localIso);
        return {
          jobId: id,
          scheduledAtUtc: !isNaN(utcDate.getTime()) ? utcDate.toISOString() : new Date().toISOString()
        };
      });

      await onComplete({
        jobIds: selectedIds,
        startDateTimeUtc: new Date(startDateTime).toISOString(),
        customSchedules
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
              <CalendarClock className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Auto-Drip Bulk Scheduler</h2>
              <p className="text-xs text-slate-500">
                Stagger and schedule multiple ready articles onto WordPress automatically with custom timing control.
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Configuration controls */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <WeeklyTimetableSelector
              itemCount={selectedIds.length}
              startDateTime={startDateTime}
              onStartDateTimeChange={(val) => {
                setStartDateTime(val);
                setCustomJobTimings({});
              }}
              customTimings={customJobTimings}
              onCustomTimingChange={handleCustomTimingChange}
              onCalculatedSlotsChange={setCalculatedSlots}
            />
          </div>

          {/* Interactive Posts Selection & Timetable */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-teal-600" />
                Select Posts & Fine-Tune Individual Timing
              </span>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-xs text-teal-700 hover:text-teal-800 font-semibold"
              >
                {selectedIds.length === eligibleJobs.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto bg-white shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-600 sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="p-3 w-10 text-center">#</th>
                    <th className="p-3">Keyword / Title</th>
                    <th className="p-3">Audience Peak Slot</th>
                    <th className="p-3">Target Site</th>
                    <th className="p-3 text-right">Scheduled Date & Time (Click to Edit)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {eligibleJobs.map((job) => {
                    const isSelected = selectedIds.includes(job._id);
                    const selectedIdx = selectedIds.indexOf(job._id);
                    const slotIso = isSelected ? getSlotDate(job._id) : '';
                    const isCustomEdited = !!customJobTimings[job._id];
                    const slotMeta = selectedIdx !== -1 ? calculatedSlots[selectedIdx] : null;

                    return (
                      <tr 
                        key={job._id}
                        className={`transition hover:bg-slate-50 ${isSelected ? 'bg-teal-50/20' : 'opacity-50'}`}
                      >
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectJob(job._id)}
                            className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                          />
                        </td>
                        <td className="p-3 font-medium text-slate-900 max-w-xs truncate">
                          {job.title || job.keyword}
                        </td>
                        <td className="p-3">
                          {isSelected && slotMeta ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                {slotMeta.dayName}
                              </span>
                              <span className="text-[11px] text-slate-500 truncate max-w-[160px]" title={slotMeta.note}>
                                {slotMeta.note}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-600">
                          {job.siteId?.name || 'WordPress'}
                        </td>
                        <td className="p-3 text-right">
                          {isSelected && slotIso ? (
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="datetime-local"
                                value={slotIso}
                                onChange={(e) => handleCustomTimingChange(job._id, e.target.value)}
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
                          ) : (
                            <span className="text-slate-400">Not queued</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {selectedIds.length > 0 && (
              <span>
                Span: <strong>{(((selectedIds.length - 1) * getIntervalHours()) / 24).toFixed(1)}</strong> days total drip coverage
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/60 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting || selectedIds.length === 0}
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-xl transition shadow-xs flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Scheduling on WordPress...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Auto-Schedule ({selectedIds.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
