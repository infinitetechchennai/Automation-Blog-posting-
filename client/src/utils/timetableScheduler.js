/**
 * Weekly Timetable Scheduling Engine
 * Implements the Full Weekly LinkedIn Timetable with Best Overlap Slots (IST + US ET),
 * India Audience, and USA Audience presets, plus full customization and individual slot editing.
 */

export const WEEKLY_TIMETABLE_PRESETS = {
  dual_2perday: {
    id: 'dual_2perday',
    name: '2 Posts Per Day (1 India Peak + 1 USA Peak)',
    shortName: '2 Posts/Day (1 India + 1 USA)',
    badge: 'Recommended',
    description: 'Exactly 2 posts/day: 1st post at 10:00 AM IST (India Morning) & 2nd post at 7:30 PM IST (USA Morning 9:00 AM ET).',
    days: {
      0: { name: 'Sunday', slots: ['10:00', '19:30'], note: '🇮🇳 India 10 AM IST + 🇺🇸 USA Sun 9 AM ET' },
      1: { name: 'Monday', slots: ['10:00', '19:30'], note: '🇮🇳 India 10 AM IST + 🇺🇸 USA Mon 9 AM ET' },
      2: { name: 'Tuesday', slots: ['10:00', '19:30'], note: '🇮🇳 India 10 AM IST + 🇺🇸 USA Tue 9 AM ET (Peak)' },
      3: { name: 'Wednesday', slots: ['10:00', '19:30'], note: '🇮🇳 India 10 AM IST + 🇺🇸 USA Wed 9 AM ET (Peak)' },
      4: { name: 'Thursday', slots: ['10:00', '19:30'], note: '🇮🇳 India 10 AM IST + 🇺🇸 USA Thu 9 AM ET (Peak)' },
      5: { name: 'Friday', slots: ['10:00', '19:30'], note: '🇮🇳 India 10 AM IST + 🇺🇸 USA Fri 9 AM ET' },
      6: { name: 'Saturday', slots: ['10:00', '19:30'], note: '🇮🇳 India 10 AM IST + 🇺🇸 USA Sat 9 AM ET' },
    }
  },
  overlap: {
    id: 'overlap',
    name: 'Best Overlap Slots (India + USA - Hits Both)',
    shortName: 'Global Overlap (IST + US)',
    badge: 'Standard',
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
    shortName: 'USA Audience (ET + IST)',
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
  },
  dual_prime: {
    id: 'dual_prime',
    name: '24h Dual Prime (Both USA Day + India Day Active)',
    shortName: 'Dual Prime (India + USA All-Day)',
    badge: '24h Global',
    description: 'Publishes during BOTH Indian business hours (10:30 AM & 1:30 PM IST) AND US peak business hours (7:30 PM & 10:30 PM IST = 9:00 AM & 12:00 PM ET).',
    days: {
      0: { name: 'Sunday', slots: ['11:00', '19:30'], note: 'India morning read + US Sun 9 AM ET' },
      1: { name: 'Monday', slots: ['10:30', '19:30', '22:30'], note: 'India 10:30 AM + US 9:00 AM & 12:00 PM ET' },
      2: { name: 'Tuesday', slots: ['10:30', '13:30', '19:30', '22:30'], note: 'Peak 4-Slot: India morning/lunch + US morning/lunch' },
      3: { name: 'Wednesday', slots: ['10:30', '13:30', '19:30', '22:30'], note: 'Peak 4-Slot: India morning/lunch + US morning/lunch' },
      4: { name: 'Thursday', slots: ['10:30', '13:30', '19:30', '22:30'], note: 'Peak 4-Slot: India morning/lunch + US morning/lunch' },
      5: { name: 'Friday', slots: ['10:30', '19:00'], note: 'India morning catchup + US 8:30 AM ET' },
      6: { name: 'Saturday', slots: ['11:30', '20:00'], note: 'Weekend casual scrolling (India & US)' },
    }
  }
};

/**
 * Formats a Date object or ISO string into exact 🇮🇳 IST and 🇺🇸 US Eastern (ET) representations.
 */
export function formatDualTime(dateOrIso) {
  if (!dateOrIso) return { ist: '—', usEt: '—', formatted: '—', shortIst: '', shortUsEt: '' };
  const d = new Date(dateOrIso);
  if (isNaN(d.getTime())) return { ist: '—', usEt: '—', formatted: '—', shortIst: '', shortUsEt: '' };

  const istTime = d.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  const istDate = d.toLocaleDateString('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric'
  });

  const usTime = d.toLocaleTimeString('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  const usDate = d.toLocaleDateString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric'
  });

  return {
    ist: `${istDate}, ${istTime} IST`,
    usEt: `${usDate}, ${usTime} ET`,
    shortIst: `${istTime} IST`,
    shortUsEt: `${usTime} ET`,
    formatted: `${istDate} ${istTime} IST (🇺🇸 ${usTime} ET)`
  };
}

/**
 * Converts a 24-hr time slot string (e.g. "19:30") assumed in IST to a dual "7:30 PM IST (🇺🇸 9:00 AM ET)" string.
 */
export function convertSlotToDualString(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return timeStr;
  const parts = timeStr.trim().split(':');
  const hh = Number(parts[0]);
  const mm = Number(parts[1]);
  if (isNaN(hh) || isNaN(mm)) return timeStr;

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const iso = `${year}-${month}-${day}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+05:30`;
  const d = new Date(iso);

  if (isNaN(d.getTime())) return timeStr;

  const istTime = d.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  const usTime = d.toLocaleTimeString('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  return `${istTime} IST (🇺🇸 ${usTime} ET)`;
}

/**
 * Generate sequential schedule dates for an array of items according to a weekly timetable.
 * @param {number} count Number of slots needed
 * @param {string|Date} startDateTime Starting datetime string (local "YYYY-MM-DDTHH:mm")
 * @param {object} customTimetable Weekly timetable configuration object
 * @returns {Array<{ localIso: string, dayName: string, timeLabel: string, note: string }>}
 */
export function calculateTimetableSlots(count, startDateTime, customTimetable = WEEKLY_TIMETABLE_PRESETS.dual_2perday) {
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
          const dual = formatDualTime(slotDate);

          results.push({
            localIso,
            dayName: dayConfig.name,
            dateLabel,
            timeLabel,
            istLabel: dual.ist,
            usEtLabel: dual.usEt,
            shortIst: dual.shortIst,
            shortUsEt: dual.shortUsEt,
            dualLabel: dual.formatted,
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
