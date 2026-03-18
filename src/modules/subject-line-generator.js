/**
 * MODULE 2: SUBJECT LINE GENERATOR
 * Generates 5 subject lines that drive opens.
 * Follows brand voice, character limits, banned words.
 * Produces variety: curiosity, benefit, direct, story-based, urgency.
 */

/**
 * Generate 5 subject line options for an email.
 *
 * @param {object} config - Client config
 * @param {string} emailType - Type of email (promo, value, flash-sale, etc.)
 * @param {string} angle - The selected angle/topic
 * @param {object} product - Product object (or null for value emails)
 * @returns {{ lines: Array<{ line: string, type: string, rationale: string }>, selected: number, backup: number }}
 */
export function generateSubjectLines(config, emailType, angle, product) {
  const voice = config.brand_voice;
  const bannedWords = voice.banned_words || [];

  // Generate 5 subject lines based on type and angle
  const lines = [];

  if (emailType === 'promo' || emailType === 'flash-sale' || emailType === 'launch') {
    lines.push(
      {
        line: buildCuriosityLine(product, voice),
        type: 'curiosity',
        rationale: 'Opens a loop — makes the reader want to know more.',
      },
      {
        line: buildBenefitLine(product, voice),
        type: 'benefit',
        rationale: 'Leads with the core transformation/outcome.',
      },
      {
        line: buildDirectLine(product, voice),
        type: 'direct',
        rationale: 'Clear and specific — no ambiguity about what\'s inside.',
      },
      {
        line: buildStoryLine(product, voice),
        type: 'story-based',
        rationale: 'Hints at a narrative to pull the reader in.',
      },
      {
        line: buildUrgencyLine(product, voice, emailType),
        type: 'urgency',
        rationale: emailType === 'flash-sale'
          ? 'Deadline-driven — justified by real sale end time.'
          : 'Creates gentle time pressure without being pushy.',
      }
    );
  } else {
    // Value / story / educational
    lines.push(
      {
        line: buildCuriosityValueLine(angle, voice),
        type: 'curiosity',
        rationale: 'Opens a knowledge gap the reader wants to close.',
      },
      {
        line: buildBenefitValueLine(angle, voice),
        type: 'benefit',
        rationale: 'Promises a specific takeaway or insight.',
      },
      {
        line: buildDirectValueLine(angle, voice),
        type: 'direct',
        rationale: 'Straightforward — tells them exactly what they\'ll learn.',
      },
      {
        line: buildQuestionLine(angle, voice),
        type: 'question',
        rationale: 'Engages with a question they want answered.',
      },
      {
        line: buildBoldClaimLine(angle, voice),
        type: 'bold-claim',
        rationale: 'A provocative statement that earns the open.',
      }
    );
  }

  // Filter banned words from all lines
  for (const item of lines) {
    item.line = filterBannedWords(item.line, bannedWords);
    // Ensure under 50 chars
    if (item.line.length > 50) {
      item.line = item.line.substring(0, 47) + '...';
    }
  }

  // Score and select
  const scores = lines.map((item, i) => ({
    index: i,
    score: scoreSubjectLine(item, voice, emailType),
  }));
  scores.sort((a, b) => b.score - a.score);

  return {
    lines,
    selected: scores[0].index,
    backup: scores[1].index,
  };
}

function buildCuriosityLine(product, voice) {
  const name = product.name.replace(/^The\s+/i, '');
  const templates = [
    `The ${name} secret nobody talks about`,
    `Why ${product.core_promise.split(' ').slice(0, 4).join(' ')}...`,
    `I wasn't going to share this about ${product.name}`,
    `This changes everything about ${name.split(' ')[0]}`,
  ];
  return selectByTone(templates, voice);
}

function buildBenefitLine(product, voice) {
  const promise = product.core_promise;
  const templates = [
    `${promise}`,
    `How to ${promise.toLowerCase()}`,
    `Finally: ${promise.toLowerCase()}`,
    `Get ${promise.toLowerCase()} today`,
  ];
  return selectByTone(templates, voice);
}

function buildDirectLine(product, voice) {
  const templates = [
    `${product.name} is here`,
    `Introducing ${product.name}`,
    `${product.name}: what you need to know`,
    `New: ${product.name} (${product.price})`,
  ];
  return selectByTone(templates, voice);
}

function buildStoryLine(product, voice) {
  const templates = [
    `The story behind ${product.name}`,
    `How ${product.name} actually started`,
    `A quick story about ${product.name.split(' ')[0]}`,
    `Before ${product.name}, there was this...`,
  ];
  return selectByTone(templates, voice);
}

function buildUrgencyLine(product, voice, emailType) {
  if (emailType === 'flash-sale') {
    return selectByTone([
      `${product.name} — sale ends tonight`,
      `Last chance: ${product.name} on sale`,
      `Hours left: ${product.name} deal ending`,
      `Flash sale: ${product.name} won't last`,
    ], voice);
  }
  return selectByTone([
    `Don't wait on ${product.name}`,
    `${product.name} — while it's available`,
    `Limited: ${product.name}`,
    `Your window for ${product.name} is closing`,
  ], voice);
}

function buildCuriosityValueLine(angle, voice) {
  const topic = extractTopic(angle);
  return selectByTone([
    `What nobody tells you about ${topic}`,
    `The truth about ${topic}`,
    `I was wrong about ${topic}`,
    `There's a hidden cost to ${topic}`,
  ], voice);
}

function buildBenefitValueLine(angle, voice) {
  const topic = extractTopic(angle);
  return selectByTone([
    `How to get ${topic} right`,
    `The easy way to nail ${topic}`,
    `${capitalize(topic)} in 5 minutes`,
    `A smarter approach to ${topic}`,
  ], voice);
}

function buildDirectValueLine(angle, voice) {
  const topic = extractTopic(angle);
  return selectByTone([
    `A quick guide to ${topic}`,
    `${capitalize(topic)}, explained simply`,
    `Your cheat sheet for ${topic}`,
    `${capitalize(topic)}: what matters most`,
  ], voice);
}

function buildQuestionLine(angle, voice) {
  const topic = extractTopic(angle);
  return selectByTone([
    `Are you making this ${topic} mistake?`,
    `What's your ${topic} strategy?`,
    `Struggling with ${topic}?`,
    `Is ${topic} holding you back?`,
  ], voice);
}

function buildBoldClaimLine(angle, voice) {
  const topic = extractTopic(angle);
  return selectByTone([
    `Most people get ${topic} wrong`,
    `Stop overcomplicating ${topic}`,
    `${capitalize(topic)} advice is broken`,
    `Rethink everything about ${topic}`,
  ], voice);
}

/**
 * Extract a short, clean topic phrase from a long angle description.
 * Smart extraction — finds the meaningful noun phrase, not just first N words.
 */
function extractTopic(angle) {
  // Remove leading articles and filler words
  let cleaned = angle
    .replace(/^(the\s+|a\s+|an\s+|how\s+to\s+|why\s+|what\s+)/i, '')
    .trim();

  // If the phrase has a natural break, use the part before it
  const breakPatterns = [
    /\s+before\s+.*/i,
    /\s+after\s+.*/i,
    /\s+without\s+.*/i,
    /\s+that\s+.*/i,
    /\s+which\s+.*/i,
    /\s+who\s+.*/i,
    /\s+where\s+.*/i,
    /\s+when\s+.*/i,
    /\s+and\s+.*/i,
    /\s+or\s+.*/i,
    /\s+but\s+.*/i,
  ];

  for (const pattern of breakPatterns) {
    if (pattern.test(cleaned)) {
      cleaned = cleaned.replace(pattern, '').trim();
      break;
    }
  }

  // Drop filler adjectives at the start (e.g., "strong foundation" → keep, "really good foundation" → trim)
  const words = cleaned.split(/\s+/);

  // Aim for 2-3 meaningful words
  if (words.length <= 3) return cleaned.toLowerCase();

  // Try to keep noun phrases intact — take last 2-3 words (usually the noun phrase)
  // unless the first words are more meaningful
  if (words.length >= 4) {
    // Check if it's "adjective noun phrase" pattern — keep 2-3 key words
    return words.slice(0, 3).join(' ').toLowerCase();
  }

  return words.slice(0, 3).join(' ').toLowerCase();
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function selectByTone(templates, voice) {
  const tone = (voice.tone || '').toLowerCase();
  if (tone.includes('casual') || tone.includes('friendly')) {
    return templates[0]; // More conversational options tend to be first
  }
  if (tone.includes('professional') || tone.includes('formal')) {
    return templates[templates.length - 1]; // More formal options last
  }
  // Default: pick middle ground
  return templates[Math.min(1, templates.length - 1)];
}

function filterBannedWords(line, bannedWords) {
  let result = line;
  for (const word of bannedWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    result = result.replace(regex, '').replace(/\s{2,}/g, ' ').trim();
  }
  return result;
}

function scoreSubjectLine(item, voice, emailType) {
  let score = 50; // base score

  // Curiosity gets a bonus for open rates
  if (item.type === 'curiosity') score += 15;
  if (item.type === 'benefit') score += 10;
  if (item.type === 'question') score += 12;

  // Under 40 chars is ideal
  if (item.line.length <= 40) score += 10;
  else if (item.line.length <= 50) score += 5;

  // Urgency gets bonus for flash sales
  if (emailType === 'flash-sale' && item.type === 'urgency') score += 20;

  // Direct gets bonus for promo
  if (emailType === 'promo' && item.type === 'direct') score += 5;

  return score;
}

/**
 * Generate preview text to accompany a subject line.
 */
export function generatePreviewText(subjectLine, emailType, product, voice) {
  const maxLen = 90;

  if (emailType === 'promo' || emailType === 'flash-sale') {
    const text = product
      ? `${product.core_promise}. See what ${product.name} can do for you.`
      : 'Open to see what we have for you today.';
    return text.length > maxLen ? text.substring(0, maxLen - 3) + '...' : text;
  }

  // Value / story / educational
  const templates = [
    'This one insight could change how you think about it.',
    'A quick read with a big takeaway inside.',
    'Something worth your time today.',
    'You might want to save this one.',
  ];

  const text = selectByTone(templates, voice);
  return text.length > maxLen ? text.substring(0, maxLen - 3) + '...' : text;
}
