import React, { useState, useEffect, useMemo } from 'react';
import { 
  CalendarClock, 
  Clock, 
  Calendar, 
  Sparkles, 
  Sliders, 
  ChevronDown, 
  ChevronUp, 
  RotateCcw, 
  Check, 
  Globe2, 
  Flame,
  Info,
  Edit2
} from 'lucide-react';
import { WEEKLY_TIMETABLE_PRESETS, calculateTimetableSlots, formatDualTime, convertSlotToDualString } from '../utils/timetableScheduler';

export default function WeeklyTimetableSelector({
  itemCount,
  startDateTime,
  onStartDateTimeChange,
  customTimings = {},
  onCustomTimingChange,
  onCalculatedSlotsChange
}) {
  // Strategy: 'timetable' (DEFAULT) | 'interval'
  const [scheduleMode, setScheduleMode] = useState('timetable');
  
  // Preset: 'dual_2perday' (DEFAULT) | 'overlap' | 'india' | 'usa'
  const [activePresetId, setActivePresetId] = useState('dual_2perday');

  // Deep clone of timetable configuration for live customization
  const [timetableConfig, setTimetableConfig] = useState(() => {
    return JSON.parse(JSON.stringify(WEEKLY_TIMETABLE_PRESETS.dual_2perday));
  });

  // Toggle for the Weekly Timetable customizer drawer
  const [showEditor, setShowEditor] = useState(false);

  // Interval mode fallback states
  const [intervalHours, setIntervalHours] = useState(24);

  // Switch preset
  const handleSelectPreset = (presetId) => {
    setActivePresetId(presetId);
    setTimetableConfig(JSON.parse(JSON.stringify(WEEKLY_TIMETABLE_PRESETS[presetId])));
  };

  // Reset current preset to its defaults
  const handleResetPreset = () => {
    setTimetableConfig(JSON.parse(JSON.stringify(WEEKLY_TIMETABLE_PRESETS[activePresetId])));
  };

  // Update slots for a specific day of week (0 to 6)
  const handleDaySlotsChange = (dayIndex, newSlotsString) => {
    const cleanSlots = newSlotsString
      .split(',')
      .map(s => s.trim())
      .filter(s => /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(s));

    setTimetableConfig(prev => ({
      ...prev,
      days: {
        ...prev.days,
        [dayIndex]: {
          ...prev.days[dayIndex],
          slots: cleanSlots
        }
      }
    }));
  };

  // Toggle day active/inactive
  const handleToggleDay = (dayIndex) => {
    setTimetableConfig(prev => {
      const currentSlots = prev.days[dayIndex]?.slots || [];
      const defaultSlots = WEEKLY_TIMETABLE_PRESETS[activePresetId].days[dayIndex]?.slots || ['19:00'];
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayIndex]: {
            ...prev.days[dayIndex],
            slots: currentSlots.length > 0 ? [] : defaultSlots
          }
        }
      };
    });
  };

  // Calculate slots across all items
  const calculatedSlots = useMemo(() => {
    if (itemCount <= 0) return [];

    if (scheduleMode === 'timetable') {
      return calculateTimetableSlots(itemCount, startDateTime, timetableConfig);
    }

    // Interval mode fallback
    const res = [];
    const base = new Date(startDateTime);
    const validBase = isNaN(base.getTime()) ? new Date() : base;
    const intervalMs = Number(intervalHours) * 3600 * 1000;

    for (let i = 0; i < itemCount; i++) {
      const slotDate = new Date(validBase.getTime() + (i * intervalMs));
      const offset = slotDate.getTimezoneOffset() * 60000;
      const localIso = new Date(slotDate.getTime() - offset).toISOString().slice(0, 16);
      res.push({
        localIso,
        dayName: slotDate.toLocaleDateString([], { weekday: 'short' }),
        dateLabel: slotDate.toLocaleDateString([], { month: 'short', day: 'numeric' }),
        timeLabel: slotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        note: `Every ${intervalHours}h cadence`,
        timestamp: slotDate.getTime()
      });
    }
    return res;
  }, [itemCount, startDateTime, scheduleMode, timetableConfig, intervalHours]);

  // Inform parent of calculated slots
  useEffect(() => {
    if (onCalculatedSlotsChange) {
      onCalculatedSlotsChange(calculatedSlots);
    }
  }, [calculatedSlots, onCalculatedSlotsChange]);

  const activePreset = WEEKLY_TIMETABLE_PRESETS[activePresetId];

  return (
    <div className="space-y-4">
      
      {/* Strategy Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-teal-100 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-teal-600" />
            Scheduling Strategy:
          </span>
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setScheduleMode('timetable')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                scheduleMode === 'timetable'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ⭐ Weekly Timetable (Default)
            </button>
            <button
              type="button"
              onClick={() => setScheduleMode('interval')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                scheduleMode === 'interval'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ⏱️ Simple Hourly Interval
            </button>
          </div>
        </div>

        {scheduleMode === 'timetable' && (
          <button
            type="button"
            onClick={() => setShowEditor(!showEditor)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition"
          >
            <Sliders className="w-3.5 h-3.5 text-teal-600" />
            <span>{showEditor ? 'Hide Timetable Editor' : 'Edit Weekly Timetable'}</span>
            {showEditor ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* TIMETABLE MODE CONTROLS */}
      {scheduleMode === 'timetable' ? (
        <div className="space-y-3">
          
          {/* Audience Preset Selector Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {Object.values(WEEKLY_TIMETABLE_PRESETS).map(preset => {
              const isSelected = activePresetId === preset.id;
              return (
                <div
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition relative ${
                    isSelected
                      ? 'bg-teal-50/80 border-teal-500 ring-2 ring-teal-500/20'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900">{preset.shortName}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {preset.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Start Date + Context Header */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal-600" />
                Schedule Starting From (Local / IST)
              </label>
              <input
                type="datetime-local"
                value={startDateTime}
                onChange={(e) => onStartDateTimeChange(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono text-slate-800"
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-medium">
                <span className="text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 font-mono">
                  🇮🇳 {formatDualTime(startDateTime).ist}
                </span>
                <span className="text-slate-400">↔</span>
                <span className="text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-mono">
                  🇺🇸 {formatDualTime(startDateTime).usEt}
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <div className="text-xs text-slate-700 font-medium bg-white p-2.5 rounded-lg border border-slate-200 space-y-1">
                <div className="flex items-center gap-1.5 text-teal-800 font-bold">
                  <Globe2 className="w-3.5 h-3.5 text-teal-600" />
                  <span>Target Audience Alignment:</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  {activePreset.name}: {activePreset.description}
                </p>
              </div>
            </div>
          </div>

          {/* EXPANDABLE WEEKLY TIMETABLE EDIT DRAWER */}
          {showEditor && (
            <div className="p-4 bg-slate-50 border border-teal-200 rounded-xl space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-teal-600" />
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Customize Weekly Timetable Slots ({activePreset.name})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetPreset}
                  className="text-xs text-slate-500 hover:text-teal-700 font-semibold flex items-center gap-1 transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Default Slots</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500">
                Edit slot times below (24-hour format <code>HH:mm</code>, separated by commas). Disable any day to skip publishing on that day.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {[1, 2, 3, 4, 5, 6, 0].map(dayIdx => {
                  const day = timetableConfig.days[dayIdx];
                  const isPeak = dayIdx >= 2 && dayIdx <= 4;
                  const isActive = (day.slots || []).length > 0;
                  const slotsString = (day.slots || []).join(', ');

                  return (
                    <div 
                      key={dayIdx}
                      className={`p-2.5 rounded-lg border transition ${
                        isActive ? 'bg-white border-slate-200' : 'bg-slate-100/70 border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isActive}
                            onChange={() => handleToggleDay(dayIdx)}
                            className="rounded text-teal-600 focus:ring-teal-500 w-3.5 h-3.5"
                          />
                          <span className="text-xs font-bold text-slate-800">
                            {day.name} {isPeak && <span className="text-amber-600 font-extrabold text-[10px]">(Peak)</span>}
                          </span>
                        </label>
                        <span className="text-[10px] text-slate-400 truncate max-w-[180px]">
                          {day.note}
                        </span>
                      </div>

                      {isActive ? (
                        <>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={slotsString}
                              onChange={(e) => handleDaySlotsChange(dayIdx, e.target.value)}
                              placeholder="e.g. 19:00, 22:30"
                              className="w-full px-2.5 py-1 text-xs font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50 focus:bg-white"
                            />
                            <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-1 rounded border border-teal-200 shrink-0">
                              {day.slots.length} {day.slots.length === 1 ? 'Slot' : 'Slots'}
                            </span>
                          </div>
                          {day.slots.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {day.slots.map((s, sIdx) => {
                                const dual = convertSlotToDualString(s);
                                const usPart = dual.includes('(🇺🇸 ') ? dual.split('(🇺🇸 ')[1].replace(')', '') : '';
                                return (
                                  <span key={sIdx} className="text-[10px] font-mono bg-slate-50 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded flex items-center gap-1">
                                    <span className="text-teal-800 font-semibold">🇮🇳 {s}</span>
                                    {usPart && <span className="text-slate-400">→</span>}
                                    {usPart && <span className="text-blue-700 font-semibold">🇺🇸 {usPart}</span>}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">Day paused (no posts will be scheduled)</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      ) : (
        /* SIMPLE INTERVAL MODE FALLBACK */
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-teal-600" />
              Fixed Spacing Interval
            </label>
            <select
              value={intervalHours}
              onChange={(e) => setIntervalHours(Number(e.target.value))}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value={6}>Every 6 Hours (4 Posts/Day)</option>
              <option value={8}>Every 8 Hours (3 Posts/Day)</option>
              <option value={12}>Every 12 Hours (2 Posts/Day)</option>
              <option value={24}>Every 24 Hours (1 Post/Day)</option>
              <option value={48}>Every 48 Hours (Alternate Days)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-teal-600" />
              First Post Start Date
            </label>
            <input
              type="datetime-local"
              value={startDateTime}
              onChange={(e) => onStartDateTimeChange(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
            />
          </div>
        </div>
      )}

    </div>
  );
}
