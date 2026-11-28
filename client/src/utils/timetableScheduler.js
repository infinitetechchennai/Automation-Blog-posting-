/**
 * Weekly Timetable Scheduling Engine
 * Implements the Full Weekly LinkedIn Timetable with Best Overlap Slots (IST + US ET),
 * India Audience, and USA Audience presets, plus full customization and individual slot editing.
 */

export const WEEKLY_TIMETABLE_PRESETS = {
  overlap: {
    id: 'overlap',
    name: 'Best Overlap Slots (India + USA - Hits Both)',
    shortName: 'Global Overlap (IST + US)',
    badge: 'Recommended',
    description: 'Optimal slots when Indian audience is active in the evening and US East Coast is starting work (9 AM - 2 PM ET).',
    days: {
      0: { name: 'Sunday', slots: ['19:30'], note: 'India Sunday evening prep + US afternoon' },
      1: { name: 'Monday', slots: ['20:00'], note: 'India evening (7:30-9:30 PM) + US 9:30 AM ET' },
      2: { name: 'Tuesday', slots: ['19:00', '22:30'], note: 'Peak Tuesday: Overlap + US 12-2 PM ET lunch' },
      3: { name: 'Wednesday', slots: ['19:00', '23:30'], note: 'Peak Wednesday: Overlap + US 1-3 PM ET afternoon' },
      4: { name: 'Thursday', slots: ['19:00', '22:30'], note: 'Peak Thursday: Overlap + US 12-2 PM ET lunch' },
      5: { name: 'Friday', slots: ['19:00'], note: 'India wind-down + US 8:30-10 AM ET' },
      6: { name: 'Saturday', slots: ['20:00'], note: 'Light casual scrolling (7:30-9:30 PM IST)' },
    }
  },
  india: {
    id: 'india',
    name: 'India Audience Focus (IST Morning & Midday)',
    shortName: 'India Audience (IST)',
    badge: 'India Prime',
    description: 'Targeted for Indian working professionals during morning commute (9-11 AM), lunch (12-2 PM), and evening (6-8 PM).',
    days: {
      0: { name: 'Sunday', slots: ['19:00'], note: 'Sunday evening prep (6-8:30 PM)' },
      1: { name: 'Monday', slots: ['10:00', '13:30'], note: 'Morning catchup (9-11 AM) & lunch break' },
      2: { name: 'Tuesday', slots: ['09:30', '13:00', '19:00'], note: 'Peak Tuesday: Morning, lunch & evening' },
      3: { name: 'Wednesday', slots: ['09:30', '13:00', '19:00'], note: 'Peak Wednesday: Morning, lunch & evening' },
      4: { name: 'Thursday', slots: ['09:30', '13:00', '19:00'], note: 'Peak Thursday: Morning, lunch & evening' },
      5: { name: 'Friday', slots: ['10:00', '13:00'], note: 'Morning (9-11 AM) & early lunch (12-1:30 PM)' },
      6: { name: 'Saturday', slots: ['11:00'], note: 'Weekend late morning casual reading' },
    }
  },
  usa: {
    id: 'usa',
    name: 'USA Audience Focus (ET Peak converted to IST)',
    shortName: 'USA Audience (ET)',
    badge: 'US Prime',
    description: 'Aligned with US East Coast peak business hours (8 AM - 3 PM ET), scheduling in Indian evening & night.',
    days: {
      0: { name: 'Sunday', slots: ['21:30'], note: 'US Sunday afternoon prep (5-7 PM ET)' },
      1: { name: 'Monday', slots: ['19:30', '23:30'], note: 'US 9:00 AM & 1:00 PM ET' },
      2: { name: 'Tuesday', slots: ['18:30', '22:30'], note: 'US 8:00 AM & 12:00 PM ET lunch' },
      3: { name: 'Wednesday', slots: ['18:30', '23:30'], note: 'US 8:00 AM & 1:00 PM ET afternoon' },
      4: { name: 'Thursday', slots: ['18:30', '22:30'], note: 'US 8:00 AM & 12:00 PM ET lunch' },
      5: { name: 'Friday', slots: ['19:00'], note: 'US 8:30 AM ET morning' },
      6: { name: 'Saturday', slots: ['19:30'], note: 'US 9:00 AM ET casual weekend' },
    }
  }
};

/**
 * Generate sequential schedule dates for an array of items according to a weekly timetable.
 * @param {number} count Number of slots needed
 * @param {string|Date} startDateTime Starting datetime string (local "YYYY-MM-DDTHH:mm")
 * @param {object} customTimetable Weekly timetable configuration object
 * @returns {Array<{ localIso: string, dayName: string, timeLabel: string, note: string }>}
 */
export function calculateTimetableSlots(count, startDateTime, customTimetable = WEEKLY_TIMETABLE_PRESETS.overlap) {
  if (count <= 0) return [];

  const results = [];
  const baseStart = new Date(startDateTime);
  const now = new Date();
  const effectiveStart = isNaN(baseStart.getTime()) ? now : baseStart;

  // Clone date cursor starting from effectiveStart
  let cursor = new Date(effectiveStart.getTime());
  let iterations = 0;
  const maxIterations = 365; // safety cap (1 year)

  while (results.length < count && iterations < maxIterations) {
    iterations++;
    const dayOfWeek = cursor.getDay(); // 0 = Sun, 1 = Mon ...
    const dayConfig = customTimetable.days[dayOfWeek];

    if (dayConfig && Array.isArray(dayConfig.slots) && dayConfig.slots.length > 0) {
      // Sort slots chronologically
      const sortedSlots = [...dayConfig.slots].sort();

      for (const timeStr of sortedSlots) {
        if (results.length >= count) break;

        const [hours, minutes] = timeStr.split(':').map(Number);
        const slotDate = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hours, minutes, 0, 0);

        // Check if slotDate is >= effectiveStart (or current time if scheduling from today)
        if (slotDate.getTime() >= effectiveStart.getTime()) {
          const offset = slotDate.getTimezoneOffset() * 60000;
          const localIso = new Date(slotDate.getTime() - offset).toISOString().slice(0, 16);

          const timeLabel = slotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const dateLabel = slotDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

          results.push({
            localIso,
            dayName: dayConfig.name,
            dateLabel,
            timeLabel,
            note: dayConfig.note || '',
            timestamp: slotDate.getTime()
          });
        }
      }
    }

    // Advance to next day at 00:00:00
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(0, 0, 0, 0);
  }

  return results;
}
