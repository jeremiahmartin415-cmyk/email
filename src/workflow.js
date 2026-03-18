/**
 * MASTER WORKFLOW ENGINE
 * Executes the 10-step email generation pipeline.
 * Every email passes through ALL steps. No skipping.
 */

import { selectStrategy } from './modules/strategy-selector.js';
import { generateSubjectLines, generatePreviewText } from './modules/subject-line-generator.js';
import { writeEmailBody } from './modules/email-copywriter.js';
import { decideFormat, applyFormatting } from './modules/design-formatter.js';
import { runQAChecks } from './modules/qa-checker.js';
import { confirmSchedule } from './modules/scheduler.js';
import {
  getRecentLog, getLastEmail, getPromoCountThisWeek,
  getSegmentFrequencyThisWeek, wasProductRecentlyPromoted, logEntry,
} from './utils/send-log.js';

/**
 * Run the full 10-step workflow for generating an email.
 *
 * @param {object} config - Loaded and validated client config
 * @param {object} options - Override options
 * @returns {object} Complete email output package
 */
export async function runWorkflow(config, options = {}) {
  const output = { steps: [], errors: [] };
  const clientName = config.client_name;

  // ──────────────────────────────────────────
  // STEP 1: IDENTIFY TODAY'S EMAIL GOAL
  // ──────────────────────────────────────────
  const strategyResult = await selectStrategy(config, options);
  output.steps.push({ step: 1, name: 'Identify Email Goal', result: strategyResult });

  if (strategyResult.type === 'none') {
    output.aborted = true;
    output.abortReason = strategyResult.reason;
    return output;
  }

  const emailType = options.forceType || strategyResult.type;

  // ──────────────────────────────────────────
  // STEP 2: SELECT PRODUCT OR VALUE ANGLE
  // ──────────────────────────────────────────
  const productAngle = await selectProductOrAngle(config, emailType, options);
  output.steps.push({ step: 2, name: 'Select Product/Angle', result: productAngle });

  const product = productAngle.product;
  const angle = productAngle.angle;

  // ──────────────────────────────────────────
  // STEP 3: GENERATE SUBJECT LINE OPTIONS
  // ──────────────────────────────────────────
  const subjectLines = generateSubjectLines(config, emailType, angle, product);
  output.steps.push({
    step: 3,
    name: 'Generate Subject Lines',
    result: subjectLines.lines.map((l, i) => ({
      number: i + 1,
      line: l.line,
      type: l.type,
      rationale: l.rationale,
    })),
  });

  // ──────────────────────────────────────────
  // STEP 4: SELECT BEST SUBJECT LINE
  // ──────────────────────────────────────────
  const selectedSubject = subjectLines.lines[subjectLines.selected].line;
  const backupSubject = subjectLines.lines[subjectLines.backup].line;
  output.steps.push({
    step: 4,
    name: 'Select Best Subject Line',
    result: { selected: selectedSubject, backup: backupSubject },
  });

  // ──────────────────────────────────────────
  // STEP 5: WRITE EMAIL BODY
  // ──────────────────────────────────────────
  const rawBody = writeEmailBody(config, emailType, product, angle, options);
  output.steps.push({ step: 5, name: 'Write Email Body', result: '(body generated)' });

  // ──────────────────────────────────────────
  // STEP 6: DECIDE PLAIN TEXT vs DESIGNED
  // ──────────────────────────────────────────
  const formatDecision = decideFormat(config, emailType);
  output.steps.push({ step: 6, name: 'Decide Format', result: formatDecision });

  // ──────────────────────────────────────────
  // STEP 7: APPLY FORMATTING
  // ──────────────────────────────────────────
  const formattedBody = applyFormatting(rawBody, config, formatDecision.format, {
    subjectLine: selectedSubject,
    emailType,
    product,
  });
  output.steps.push({ step: 7, name: 'Apply Formatting', result: `Format: ${formatDecision.format}` });

  // ──────────────────────────────────────────
  // STEP 8: SCHEDULE SEND
  // ──────────────────────────────────────────
  const defaultSegment = options.segment || getDefaultSegment(config);
  const scheduleResult = await confirmSchedule(config, defaultSegment, options.date);
  output.steps.push({ step: 8, name: 'Schedule Send', result: scheduleResult });

  if (!scheduleResult.confirmed) {
    output.scheduleConflicts = scheduleResult.conflicts;
    output.scheduleSuggestion = scheduleResult.suggestion;
  }

  // ──────────────────────────────────────────
  // STEP 9: QA CHECK + SUBMIT FOR APPROVAL
  // ──────────────────────────────────────────
  const lastEmail = await getLastEmail(clientName);
  const promoCount = await getPromoCountThisWeek(clientName);
  const segFreq = await getSegmentFrequencyThisWeek(clientName, defaultSegment);

  const qaResult = runQAChecks({
    subjectLine: selectedSubject,
    body: formattedBody,
    config,
    emailType,
    segment: defaultSegment,
    promoCountThisWeek: promoCount,
    segmentFrequency: segFreq,
    lastProduct: lastEmail?.product || null,
    currentProduct: product?.name || null,
  });
  output.steps.push({ step: 9, name: 'QA Check', result: qaResult });

  // Generate preview text
  const previewText = generatePreviewText(selectedSubject, emailType, product, config.brand_voice);

  // ──────────────────────────────────────────
  // STEP 10: LOG ACTION
  // ──────────────────────────────────────────
  const logRecord = await logEntry(clientName, {
    email_type: emailType,
    product: product?.name || 'N/A',
    subject_line: selectedSubject,
    segment: defaultSegment,
    send_time: `${scheduleResult.schedule.date} ${scheduleResult.schedule.time}`,
    status: 'pending',
  });
  output.steps.push({ step: 10, name: 'Log Action', result: logRecord });

  // ──────────────────────────────────────────
  // ASSEMBLE FINAL OUTPUT
  // ──────────────────────────────────────────
  output.email = {
    client: clientName,
    emailType,
    product: product?.name || 'N/A',
    date: scheduleResult.schedule.date,
    time: scheduleResult.schedule.time,
    segment: defaultSegment,
    platform: config.platform,
    subjectLine: selectedSubject,
    backupSubject,
    previewText,
    body: formattedBody,
    format: formatDecision.format,
    strategyRationale: strategyResult.reason,
    angleRationale: `Angle: ${angle}. Product: ${product?.name || 'N/A'}.`,
    nextSetup: getNextSetup(emailType),
    qaResult,
    scheduleConfirmed: scheduleResult.confirmed,
    scheduleConflicts: scheduleResult.conflicts || [],
  };

  return output;
}

/**
 * Select a product or value angle for the email.
 */
async function selectProductOrAngle(config, emailType, options) {
  const promoTypes = ['promo', 'flash-sale', 'launch'];

  if (options.product) {
    const found = config.products.find(p =>
      p.name.toLowerCase() === options.product.toLowerCase()
    );
    if (found) {
      return {
        product: found,
        angle: options.angle || found.best_angle,
      };
    }
  }

  if (promoTypes.includes(emailType)) {
    // Select a product that hasn't been recently promoted
    for (const product of config.products) {
      const recent = await wasProductRecentlyPromoted(config.client_name, product.name, 7);
      if (!recent) {
        return {
          product,
          angle: product.best_angle,
        };
      }
    }
    // All products promoted recently — pick the first one (least recent by array order)
    const product = config.products[0];
    return {
      product,
      angle: product.best_angle,
    };
  }

  // Value / story / educational
  const valueAngles = [
    'building a strong foundation before scaling',
    'the mindset shift that separates beginners from experts',
    'common mistakes that cost more than you realize',
    'how to think about this differently than everyone else',
    'the one principle that changes everything',
  ];

  // Pick an angle that supports an upcoming promo
  const nextProduct = config.products[0];
  const angle = options.angle || valueAngles[Math.floor(Math.random() * valueAngles.length)];

  return {
    product: nextProduct, // Reference product for soft bridge
    angle,
  };
}

function getDefaultSegment(config) {
  const segments = config.sending.segments;
  if (!segments || segments.length === 0) return 'all';
  const first = segments[0];
  return typeof first === 'string' ? first : first.name;
}

function getNextSetup(emailType) {
  switch (emailType) {
    case 'promo':
      return 'Next email should be value-focused to maintain ratio balance.';
    case 'flash-sale':
      return 'Next email should be value or follow-up depending on sale results.';
    case 'value':
      return 'Building toward next promo opportunity based on ratio.';
    case 'story':
      return 'Story builds brand connection — can lead into value or soft promo next.';
    case 're-engagement':
      return 'Monitor open rates. Follow up with value for re-engaged subscribers.';
    case 'winback':
      return 'Check engagement. Remove non-openers after winback sequence.';
    default:
      return 'Continue with scheduled content calendar.';
  }
}

/**
 * Format the final email output in the spec-defined structure.
 */
export function formatEmailOutput(output) {
  if (output.aborted) {
    return `\n═══════════════════════════════════════════\nNO EMAIL TODAY\n═══════════════════════════════════════════\n\nReason: ${output.abortReason}\n\n═══════════════════════════════════════════\n`;
  }

  const e = output.email;
  const qa = e.qaResult;

  let result = '';

  result += `\n═══════════════════════════════════════════\n`;
  result += `CLIENT: ${e.client}\n`;
  result += `EMAIL TYPE: ${e.emailType}\n`;
  result += `PRODUCT: ${e.product}\n`;
  result += `DATE: ${e.date}\n`;
  result += `TIME: ${e.time}\n`;
  result += `SEGMENT: ${e.segment}\n`;
  result += `PLATFORM: ${e.platform}\n`;
  result += `═══════════════════════════════════════════\n\n`;

  result += `SUBJECT LINE: ${e.subjectLine}\n`;
  result += `BACKUP SUBJECT: ${e.backupSubject}\n`;
  result += `PREVIEW TEXT: ${e.previewText}\n\n`;

  result += `───────────────────────────────────────────\n`;
  result += `EMAIL BODY:\n`;
  result += `───────────────────────────────────────────\n\n`;
  result += `${e.body}\n\n`;

  result += `───────────────────────────────────────────\n`;
  result += `STRATEGIC RATIONALE:\n`;
  result += `───────────────────────────────────────────\n\n`;
  result += `— Why this email type today: ${e.strategyRationale}\n`;
  result += `— Why this angle/product: ${e.angleRationale}\n`;
  result += `— What this email sets up next: ${e.nextSetup}\n\n`;

  result += `───────────────────────────────────────────\n`;
  result += `QA CHECKLIST:\n`;
  result += `───────────────────────────────────────────\n`;
  for (const check of qa.checks) {
    const mark = check.passed ? 'x' : ' ';
    result += `[${mark}] ${check.name}${check.passed ? '' : ' — ' + check.note}\n`;
  }
  result += '\n';

  if (e.scheduleConflicts && e.scheduleConflicts.length > 0) {
    result += `───────────────────────────────────────────\n`;
    result += `SCHEDULE CONFLICTS:\n`;
    result += `───────────────────────────────────────────\n`;
    for (const conflict of e.scheduleConflicts) {
      result += `⚠ ${conflict}\n`;
    }
    result += '\n';
  }

  result += `═══════════════════════════════════════════\n`;
  result += `STATUS: AWAITING APPROVAL\n`;
  result += `═══════════════════════════════════════════\n`;

  return result;
}
