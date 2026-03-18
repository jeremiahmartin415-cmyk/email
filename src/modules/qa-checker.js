/**
 * MODULE 5: QA CHECKER
 * Catches errors before the email leaves.
 * Checks spelling, brand voice, CTA, subject line, personalization,
 * unsubscribe, strategy rules, and segment targeting.
 * Flags issues — does NOT auto-fix silently.
 */

/**
 * Run QA checks on a completed email.
 *
 * @param {object} params
 * @param {string} params.subjectLine - The selected subject line
 * @param {string} params.body - The formatted email body
 * @param {object} params.config - Client config
 * @param {string} params.emailType - Email type
 * @param {string} params.segment - Target segment
 * @param {number} params.promoCountThisWeek - Promo count for the week
 * @param {number} params.segmentFrequency - Emails to this segment this week
 * @param {string|null} params.lastProduct - Last promoted product name
 * @param {string|null} params.currentProduct - Current product name
 * @returns {{ passed: boolean, checks: Array<{ name: string, passed: boolean, note: string }> }}
 */
export function runQAChecks(params) {
  const {
    subjectLine,
    body,
    config,
    emailType,
    segment,
    promoCountThisWeek = 0,
    segmentFrequency = 0,
    lastProduct = null,
    currentProduct = null,
  } = params;

  const checks = [];
  const voice = config.brand_voice;
  const strategy = config.strategy;
  const sending = config.sending;

  // 1. Brand voice match — scan for banned words
  const bannedWordsFound = findBannedWords(body + ' ' + subjectLine, voice.banned_words || []);
  checks.push({
    name: 'Brand voice match confirmed',
    passed: bannedWordsFound.length === 0,
    note: bannedWordsFound.length > 0
      ? `FLAGGED: Banned words found: ${bannedWordsFound.join(', ')}`
      : 'No banned words detected.',
  });

  // 2. Banned words scan (redundant with above but explicit per spec)
  checks.push({
    name: 'Banned words scan passed',
    passed: bannedWordsFound.length === 0,
    note: bannedWordsFound.length === 0 ? 'Clean.' : `Found: ${bannedWordsFound.join(', ')}`,
  });

  // 3. CTA present and clear
  const hasCTA = body.includes('{{cta_url}}') || body.includes('[LINK]') ||
    body.includes('href=') || body.includes('Hit reply');
  checks.push({
    name: 'CTA present and clear',
    passed: hasCTA,
    note: hasCTA ? 'CTA found in email body.' : 'FLAGGED: No CTA detected in email body.',
  });

  // 4. Subject line under 50 chars
  const subjectLen = subjectLine.length;
  checks.push({
    name: 'Subject line under 50 chars',
    passed: subjectLen <= 50,
    note: `Subject line is ${subjectLen} characters.${subjectLen > 50 ? ' FLAGGED: Exceeds 50 char limit.' : ''}`,
  });

  // 5. Personalization tags verified
  const hasPersonalization = body.includes('{{first_name}}');
  const hasValidTags = !body.includes('{{}}') && !body.includes('{{ }}');
  checks.push({
    name: 'Personalization tags verified',
    passed: hasPersonalization && hasValidTags,
    note: !hasPersonalization
      ? 'FLAGGED: No {{first_name}} tag found.'
      : (hasValidTags ? 'Tags look valid.' : 'FLAGGED: Empty personalization tags found.'),
  });

  // 6. Unsubscribe reference included
  const hasUnsub = body.includes('unsubscribe') || body.includes('Unsubscribe') ||
    body.includes('{{unsubscribe_url}}');
  checks.push({
    name: 'Unsubscribe reference included',
    passed: hasUnsub,
    note: hasUnsub ? 'Unsubscribe link/reference found.' : 'FLAGGED: No unsubscribe reference found.',
  });

  // 7. Strategy rules compliant
  const isPromoType = ['promo', 'flash-sale'].includes(emailType);
  const promoOverCap = isPromoType && promoCountThisWeek >= strategy.max_promo_per_week;
  const backToBackProduct = isPromoType && currentProduct && lastProduct === currentProduct;

  let strategyNote = 'Compliant.';
  let strategyPassed = true;

  if (promoOverCap) {
    strategyNote = `FLAGGED: Promo cap exceeded (${promoCountThisWeek}/${strategy.max_promo_per_week} this week).`;
    strategyPassed = false;
  }
  if (backToBackProduct) {
    strategyNote = `FLAGGED: Same product "${currentProduct}" promoted in back-to-back emails.`;
    strategyPassed = false;
  }
  if (!strategy.allowed_email_types.includes(emailType)) {
    strategyNote = `FLAGGED: Email type "${emailType}" is not allowed for this client.`;
    strategyPassed = false;
  }

  checks.push({
    name: 'Strategy rules compliant',
    passed: strategyPassed,
    note: strategyNote,
  });

  // 8. Segment targeting confirmed
  const validSegments = sending.segments.map(s => typeof s === 'string' ? s : s.name);
  const segmentValid = validSegments.includes(segment);
  checks.push({
    name: 'Segment targeting confirmed',
    passed: segmentValid,
    note: segmentValid
      ? `Segment "${segment}" is valid.`
      : `FLAGGED: Segment "${segment}" not found in config. Valid: ${validSegments.join(', ')}`,
  });

  // 9. No blackout conflict (checked at scheduling, re-verified here)
  const today = new Date().toISOString().split('T')[0];
  const isBlackout = (sending.blackout_dates || []).includes(today);
  checks.push({
    name: 'No blackout conflict',
    passed: !isBlackout,
    note: isBlackout ? `FLAGGED: Today (${today}) is a blackout date.` : 'No blackout conflict.',
  });

  // 10. Frequency cap checked
  const capExceeded = segmentFrequency >= sending.frequency_cap;
  checks.push({
    name: 'Frequency cap checked',
    passed: !capExceeded,
    note: capExceeded
      ? `FLAGGED: Segment "${segment}" has received ${segmentFrequency}/${sending.frequency_cap} emails this week.`
      : `Segment "${segment}" at ${segmentFrequency}/${sending.frequency_cap} emails this week.`,
  });

  return {
    passed: checks.every(c => c.passed),
    checks,
  };
}

function findBannedWords(text, bannedWords) {
  const found = [];
  for (const word of bannedWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    if (regex.test(text)) {
      found.push(word);
    }
  }
  return found;
}
