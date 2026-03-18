/**
 * MODULE 6: SCHEDULER
 * Confirms send timing is correct.
 * Checks send days, send times, blackout dates, frequency cap.
 * Never schedules on a blackout date. No exceptions.
 */

import { getSegmentFrequencyThisWeek } from '../utils/send-log.js';

/**
 * Validate and confirm the schedule for sending an email.
 *
 * @param {object} config - Client config
 * @param {string} segment - Target segment name
 * @param {string|null} requestedDate - Specific date requested (YYYY-MM-DD) or null for today
 * @returns {Promise<{ confirmed: boolean, schedule: object, conflicts: string[] }>}
 */
export async function confirmSchedule(config, segment, requestedDate = null) {
  const sending = config.sending;
  const conflicts = [];

  // Determine the target date
  const targetDate = requestedDate ? new Date(requestedDate + 'T00:00:00') : new Date();
  const dateStr = targetDate.toISOString().split('T')[0];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const targetDay = dayNames[targetDate.getDay()];

  // Check if target day is an allowed send day
  if (!sending.send_days.includes(targetDay)) {
    conflicts.push(`${targetDay} is not a scheduled send day. Allowed: ${sending.send_days.join(', ')}.`);
  }

  // Check blackout dates
  if ((sending.blackout_dates || []).includes(dateStr)) {
    conflicts.push(`${dateStr} is a blackout date. Cannot send.`);
  }

  // Check segment validity
  const validSegments = sending.segments.map(s => typeof s === 'string' ? s : s.name);
  if (!validSegments.includes(segment)) {
    conflicts.push(`Segment "${segment}" not found. Valid segments: ${validSegments.join(', ')}.`);
  }

  // Check frequency cap
  const segmentFreq = await getSegmentFrequencyThisWeek(config.client_name, segment);
  if (segmentFreq >= sending.frequency_cap) {
    conflicts.push(
      `Segment "${segment}" has reached the frequency cap (${segmentFreq}/${sending.frequency_cap} emails this week).`
    );
  }

  const schedule = {
    date: dateStr,
    day: targetDay,
    time: sending.send_times,
    segment,
    platform: config.platform,
    frequency_used: segmentFreq,
    frequency_cap: sending.frequency_cap,
  };

  if (conflicts.length > 0) {
    // Suggest alternatives
    const suggestion = suggestAlternative(config, targetDate, segment);
    return {
      confirmed: false,
      schedule,
      conflicts,
      suggestion,
    };
  }

  return {
    confirmed: true,
    schedule,
    conflicts: [],
  };
}

/**
 * Suggest the next available send date.
 */
function suggestAlternative(config, fromDate, segment) {
  const sending = config.sending;
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let offset = 1; offset <= 7; offset++) {
    const candidate = new Date(fromDate);
    candidate.setDate(candidate.getDate() + offset);
    const candidateDay = dayNames[candidate.getDay()];
    const candidateStr = candidate.toISOString().split('T')[0];

    if (
      sending.send_days.includes(candidateDay) &&
      !(sending.blackout_dates || []).includes(candidateStr)
    ) {
      return `Suggested alternative: ${candidateDay} ${candidateStr} at ${sending.send_times}.`;
    }
  }

  return 'No available send date found in the next 7 days.';
}
