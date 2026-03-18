/**
 * MODULE 3: EMAIL COPYWRITER
 * Writes the full email body following exact structure for each type.
 * Matches brand voice, sentence length, tone, banned words.
 * Handles objections using product config.
 * Writes like a human, not a marketer. No filler. No fluff.
 */

/**
 * Write the complete email body.
 *
 * @param {object} config - Client config
 * @param {string} emailType - promo | value | flash-sale | story | educational | re-engagement | winback
 * @param {object|null} product - Product object or null
 * @param {string} angle - The angle/topic
 * @param {object} options - Additional options (discount, deadline, etc.)
 * @returns {string} Complete email body
 */
export function writeEmailBody(config, emailType, product, angle, options = {}) {
  const voice = config.brand_voice;

  let body;
  switch (emailType) {
    case 'promo':
      body = writePromoEmail(product, voice, config.strategy);
      break;
    case 'flash-sale':
      body = writeFlashSaleEmail(product, voice, options);
      break;
    case 'value':
    case 'educational':
      body = writeValueEmail(angle, voice, product, config.strategy);
      break;
    case 'story':
      body = writeStoryEmail(angle, voice, product, config.strategy);
      break;
    case 're-engagement':
      body = writeReEngagementEmail(voice, product, config.strategy);
      break;
    case 'winback':
      body = writeWinbackEmail(voice, product, config.strategy);
      break;
    default:
      body = writeValueEmail(angle, voice, product, config.strategy);
  }

  // Filter banned words
  body = filterBannedWords(body, voice.banned_words || []);

  // Add personalization tag
  body = `Hey {{first_name}},\n\n${body}`;

  return body;
}

function writePromoEmail(product, voice, strategy) {
  const ctaStyle = strategy.cta_style;
  const sections = [];

  // 1. Hook (1-2 sentences — pattern interrupt or emotional trigger)
  sections.push(getPromoHook(product, voice));

  // 2. Problem agitation (2-3 sentences — make the pain real)
  sections.push(getPromoAgitation(product, voice));

  // 3. Product introduction (bridge from problem to solution)
  sections.push(getProductIntro(product, voice));

  // 4. Core promise + proof
  sections.push(getPromiseAndProof(product, voice));

  // 5. Objection handling
  sections.push(getObjectionHandling(product, voice));

  // 6. CTA
  sections.push(getCTA(product, ctaStyle, voice));

  // 7. P.S. line
  sections.push(getPSLine(product, voice));

  return sections.join('\n\n');
}

function writeFlashSaleEmail(product, voice, options) {
  const discount = options.discount || '20%';
  const deadline = options.deadline || 'tonight at midnight';
  const sections = [];

  // 1. Urgency hook
  sections.push(`This is time-sensitive: ${product.name} is ${discount} off — but only until ${deadline}.`);

  // 2. What's on sale + discount
  sections.push(`Right now, you can get ${product.name} for ${discount} off the regular price of ${product.price}.\n\nThat's the lowest we've ever offered it.`);

  // 3. Why now
  sections.push(options.saleReason ||
    `We don't do sales often. When we do, there's a reason. This one's simple: we want more people to experience what ${product.name} can do.`);

  // 4. Social proof or quick benefit
  sections.push(`Here's what ${product.name} delivers: ${product.core_promise}.\n\nThat's not a marketing claim — it's what people tell us after using it.`);

  // 5. CTA with deadline
  sections.push(`→ Get ${product.name} at ${discount} off before ${deadline}:\n[LINK]\n\nOnce the timer hits zero, the price goes back up. No exceptions.`);

  // 6. P.S. with countdown reminder
  sections.push(`P.S. — ${deadline}. That's it. After that, full price. Don't sit on this one.`);

  return sections.join('\n\n');
}

function writeValueEmail(angle, voice, product, strategy) {
  const sections = [];
  const topic = extractTopic(angle);

  // 1. Hook (curiosity or bold claim)
  sections.push(
    `Here's something most people get wrong about ${topic}.` +
    `\n\nAnd it costs them more than they realize.`
  );

  // 2. Story or insight (actual value — teach something real)
  sections.push(
    `Let me break it down simply.` +
    `\n\nMost people approach ${topic} by jumping straight to tactics. They look for the shortcut, the template, the "one weird trick." And that's exactly why they stay stuck.` +
    `\n\nThe real shift happens when you understand the principle underneath. When you see why something works — not just what to do — everything clicks into place.` +
    `\n\nThink of it this way: tactics change every six months. Principles last decades. The people who win long-term are the ones who build from the foundation up.`
  );

  // 3. Key takeaway (one actionable thing)
  sections.push(
    `Here's your one takeaway: stop chasing shortcuts and start building from the foundation.` +
    `\n\nNext time you're working on ${topic}, ask yourself: "Am I following a tactic or applying a principle?" That one question will change how you approach everything.`
  );

  // 4. Soft bridge to product (optional, only if natural)
  if (product && strategy.cta_style !== 'soft') {
    sections.push(
      `This is exactly the approach we built into ${product.name}. It's designed around this principle — not around hype.` +
      `\n\nIf you want to see how it works: [LINK]`
    );
  } else if (product) {
    sections.push(`(This is also the philosophy behind ${product.name}, if you've been curious about it.)`);
  }

  // 5. CTA (content-appropriate)
  if (!product) {
    sections.push(`Hit reply and tell me: what's the biggest thing you're working on right now? I read every response.`);
  }

  return sections.join('\n\n');
}

/**
 * Extract a short topic phrase from a long angle description.
 */
function extractTopic(angle) {
  let cleaned = angle
    .replace(/^(the\s+|a\s+|an\s+|how\s+to\s+|why\s+|what\s+)/i, '')
    .trim();

  const breakPatterns = [
    /\s+before\s+.*/i, /\s+after\s+.*/i, /\s+without\s+.*/i,
    /\s+that\s+.*/i, /\s+which\s+.*/i, /\s+and\s+.*/i,
    /\s+or\s+.*/i, /\s+but\s+.*/i,
  ];
  for (const pattern of breakPatterns) {
    if (pattern.test(cleaned)) {
      cleaned = cleaned.replace(pattern, '').trim();
      break;
    }
  }

  const words = cleaned.split(/\s+/);
  return (words.length <= 3 ? cleaned : words.slice(0, 3).join(' ')).toLowerCase();
}

function writeStoryEmail(angle, voice, product, strategy) {
  const sections = [];

  sections.push(`Let me tell you a quick story.\n\nIt's about ${angle.toLowerCase()}, and it changed how I think about everything.`);

  sections.push(`It started with a problem I didn't even know I had. I was doing everything "right" — following the playbook, checking the boxes. But the results weren't there.\n\nThen one day, something shifted. I realized the approach was wrong from the start. Not the tactics — the thinking behind them.`);

  sections.push(`The lesson? Sometimes you have to unlearn before you can learn. The thing holding you back might be the thing you're most certain about.`);

  if (product) {
    sections.push(`That realization is what led to ${product.name}. It was built on this exact insight.\n\nIf this resonates, take a look: [LINK]`);
  } else {
    sections.push(`Think about where this applies in your own work. What's the thing you're most certain about that might actually be wrong?`);
  }

  return sections.join('\n\n');
}

function writeReEngagementEmail(voice, product, strategy) {
  const sections = [];

  sections.push(`It's been a while since we've heard from you.\n\nNo guilt trip. No "we miss you" clichés. Just a genuine check-in.`);

  sections.push(`A lot has changed since you last opened one of these. We've been heads down working on things we think you'll actually care about.`);

  if (product) {
    sections.push(`The biggest thing? ${product.name}.\n\n${product.core_promise}.\n\nWe built it because people kept asking for exactly this.`);
  }

  sections.push(`If you're still interested in hearing from us, you don't need to do anything. Just keep opening.\n\nIf not, no hard feelings. There's an unsubscribe link below.\n\nEither way — thanks for being here.`);

  return sections.join('\n\n');
}

function writeWinbackEmail(voice, product, strategy) {
  const sections = [];

  sections.push(`Quick question: what would it take to earn your attention back?\n\nSeriously — I'm asking.`);

  sections.push(`We know your inbox is full. We know you've got a hundred things competing for your focus. So here's the deal: if what we're sending isn't useful, tell us.\n\nBut if there's even a chance you're still interested...`);

  if (product) {
    sections.push(`We just released ${product.name}.\n\n${product.core_promise}.\n\nIt's the best thing we've made. And we'd love for you to see it.\n\n→ Check it out here: [LINK]`);
  }

  sections.push(`Hit reply and let me know what you'd actually want from us. I'll make it happen.\n\nOr don't — and we'll take the hint. No hard feelings either way.`);

  return sections.join('\n\n');
}

// --- Helper functions ---

function getPromoHook(product, voice) {
  return `You know that feeling when something finally just works?\n\nThat's what I want to talk about today.`;
}

function getPromoAgitation(product, voice) {
  const objection = product.primary_objection || 'it seems too good to be true';
  return `Here's the thing — ${product.best_angle.toLowerCase()}. And yet, most people keep doing it the hard way. They waste time, waste energy, and end up frustrated.\n\nThe worst part? They think that's normal.`;
}

function getProductIntro(product, voice) {
  return `That's exactly why we created ${product.name}.\n\nNot as another option on the shelf. As the solution to the specific problem you're facing right now.`;
}

function getPromiseAndProof(product, voice) {
  return `Here's what ${product.name} does: ${product.core_promise}.\n\nThis isn't theory. It's built on real results from real people who were stuck in the same spot you might be in right now.`;
}

function getObjectionHandling(product, voice) {
  return `Now, I know what you might be thinking: "${product.primary_objection}."\n\nFair. But here's the thing — ${product.name} was designed with that exact concern in mind. We didn't ignore it. We solved it.`;
}

function getCTA(product, ctaStyle, voice) {
  switch (ctaStyle) {
    case 'soft':
      return `If this sounds like it could help, take a look:\n[LINK]\n\nNo pressure. Just see if it fits.`;
    case 'urgency-based':
      return `→ Get ${product.name} now:\n[LINK]\n\nThe sooner you start, the sooner things change.`;
    case 'direct':
      return `→ Get ${product.name} here:\n[LINK]`;
    case 'mixed':
    default:
      return `Ready to make the shift? Here's your next step:\n\n→ Get ${product.name}: [LINK]`;
  }
}

function getPSLine(product, voice) {
  return `P.S. — If you've been on the fence about ${product.name}, this is your sign. ${product.core_promise}. That's worth exploring, right?\n\n[LINK]`;
}

function filterBannedWords(text, bannedWords) {
  let result = text;
  for (const word of bannedWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    result = result.replace(regex, '___');
  }
  // Clean up extra horizontal spaces (but preserve newlines)
  result = result.replace(/[^\S\n]{2,}/g, ' ');
  // If any banned words were found, flag it
  if (result.includes('___')) {
    result = result.replace(/___/g, '[WORD_REMOVED]');
  }
  return result;
}
