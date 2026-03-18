/**
 * MODULE 1: STRATEGY SELECTOR
 * Decides what type of email to send and why.
 * Checks: send log, content calendar, strategy rules, blackout dates.
 * Conservative — when in doubt, sends value over promo.
 */

import { getRecentLog, getPromoCountThisWeek } from '../utils/send-log.js';

/**
 * Determine today's email type based on strategy rules and send history.
 *
 * @param {object} config - The active client config
 * @param {object} options - Override options (e.g., { forceType: 'flash-sale' })
 * @returns {{ type: string, reason: string }}
 */
export async function selectStrategy(config, options = {}) {
  const clientName = config.client_name;
  const rules = config.strategy;
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayDay = dayNames[today.getDay()];

  // Check blackout dates
  if (config.sending.blackout_dates?.includes(todayStr)) {
    return {
      type: 'none',
      reason: `Today (${todayStr}) is a blackout date. No email will be sent.`,
    };
  }

  // Check if today is an allowed send day
  if (!config.sending.send_days.includes(todayDay)) {
    return {
      type: 'none',
      reason: `Today (${todayDay}) is not a scheduled send day. Send days: ${config.sending.send_days.join(', ')}.`,
    };
  }

  // Force type override (e.g., flash sale command)
  if (options.forceType) {
    if (!rules.allowed_email_types.includes(options.forceType)) {
      return {
        type: 'none',
        reason: `Requested type "${options.forceType}" is not in the allowed email types for this client.`,
      };
    }
    return {
      type: options.forceType,
      reason: `Forced override: operator requested ${options.forceType} email.`,
    };
  }

  // Check active overrides
  if (options.valueOnlyWeek) {
    return {
      type: 'value',
      reason: 'Value-only week override is active. Sending value email.',
    };
  }

  // Get recent send history
  const recentLog = await getRecentLog(clientName, 5);
  const promoCount = await getPromoCountThisWeek(clientName);

  // Parse the value-to-promo ratio (e.g., "3:1" means 3 value per 1 promo)
  const [valueRatio, promoRatio] = rules.value_to_promo_ratio.split(':').map(Number);

  // Check promo cap
  const promoCapReached = promoCount >= rules.max_promo_per_week;

  // Determine based on recent history
  const recentTypes = recentLog.map(e => e.email_type);
  const lastType = recentTypes.length > 0 ? recentTypes[recentTypes.length - 1] : null;

  // Count consecutive value emails
  let consecutiveValue = 0;
  for (let i = recentTypes.length - 1; i >= 0; i--) {
    if (recentTypes[i] === 'value' || recentTypes[i] === 'story' || recentTypes[i] === 'educational') {
      consecutiveValue++;
    } else {
      break;
    }
  }

  // If last email was promo, must send value next
  if (lastType === 'promo' || lastType === 'flash-sale') {
    return {
      type: 'value',
      reason: `Last email was ${lastType}. Sending value email to maintain ratio.`,
    };
  }

  // If we've sent enough value emails to justify a promo
  if (consecutiveValue >= valueRatio && !promoCapReached) {
    // Promo-heavy week override
    if (options.promoHeavyWeek) {
      return {
        type: 'promo',
        reason: `Promo-heavy week active. ${consecutiveValue} value emails sent since last promo. Promo eligible.`,
      };
    }
    return {
      type: 'promo',
      reason: `${consecutiveValue} consecutive value emails sent (ratio is ${rules.value_to_promo_ratio}). Eligible for promo.`,
    };
  }

  // Promo cap reached
  if (promoCapReached) {
    return {
      type: 'value',
      reason: `Promo cap reached (${promoCount}/${rules.max_promo_per_week} this week). Sending value email.`,
    };
  }

  // Default: value (conservative)
  return {
    type: 'value',
    reason: 'Default to value email. When in doubt, provide value.',
  };
}
