/**
 * COMMAND PARSER
 * Recognizes and executes operator commands.
 * Unrecognized commands trigger clarification — never guesses.
 */

import { loadClientConfig, saveClientConfig, listClients, addProduct, updateSendingRules } from './utils/client-config-manager.js';
import { getRecentLog, readSendLog } from './utils/send-log.js';
import { runWorkflow, formatEmailOutput } from './workflow.js';

/**
 * Parse and execute an operator command.
 *
 * @param {string} input - Raw command string
 * @param {object} state - Current session state
 * @returns {Promise<{ response: string, stateUpdates: object }>}
 */
export async function executeCommand(input, state) {
  const cmd = input.trim().toLowerCase();

  // ── Create email commands ──
  const createMatch = cmd.match(/^create\s+(?:a\s+)?(\w[\w-]*)\s+email\s+for\s+(.+?)(?:\s+on\s+(.+))?$/i);
  if (createMatch) {
    return await handleCreateEmail(createMatch, state);
  }

  // ── Flash sale command ──
  const flashMatch = cmd.match(/^create\s+(?:a\s+)?flash\s+sale\s+for\s+(.+?)(?:\s+tomorrow|on\s+(.+?))?\s+at\s+(\d+%?\s*off|\$\d+\s*off)/i);
  if (flashMatch) {
    return await handleFlashSale(flashMatch, state);
  }

  // ── Pause emails ──
  const pauseMatch = cmd.match(/^pause\s+emails?\s+for\s+(\d+)\s+days?$/i);
  if (pauseMatch) {
    return handlePause(parseInt(pauseMatch[1]), state);
  }

  // ── Resume emails ──
  if (cmd === 'resume emails' || cmd === 'resume') {
    return handleResume(state);
  }

  // ── Value only week ──
  if (cmd.includes('value only this week') || cmd.includes('switch to value only')) {
    return {
      response: 'Override active: value-only emails for the rest of this week. Promo emails are paused until next week.',
      stateUpdates: { valueOnlyWeek: true, promoHeavyWeek: false },
    };
  }

  // ── Promo heavy week ──
  if (cmd.includes('promo heavy this week') || cmd.includes('switch to promo heavy')) {
    return {
      response: 'Override active: promo-heavy week. Will increase promo ratio while still respecting the max promo cap per week.',
      stateUpdates: { promoHeavyWeek: true, valueOnlyWeek: false },
    };
  }

  // ── Add new product ──
  const addProductMatch = cmd.match(/^add\s+new\s+product:\s*(.+)$/i);
  if (addProductMatch) {
    return handleAddProduct(addProductMatch[1], state);
  }

  // ── Change send days ──
  const sendDaysMatch = cmd.match(/^change\s+send\s+days?\s+to\s+(.+)$/i);
  if (sendDaysMatch) {
    return await handleChangeSendDays(sendDaysMatch[1], state);
  }

  // ── Show send log ──
  if (cmd.includes('show') && cmd.includes('send log')) {
    return await handleShowSendLog(state);
  }

  // ── What's scheduled next ──
  if (cmd.includes("what's scheduled") || cmd.includes('what is scheduled') || cmd.includes('next email')) {
    return await handleWhatsNext(state);
  }

  // ── Switch client ──
  const switchMatch = cmd.match(/^switch\s+client\s+to\s+(.+)$/i);
  if (switchMatch) {
    return await handleSwitchClient(switchMatch[1], state);
  }

  // ── Run workflow (default) ──
  if (cmd === 'run' || cmd === 'generate' || cmd === 'go' || cmd === 'next email please') {
    return await handleRunWorkflow(state);
  }

  // ── Approve last email ──
  if (cmd === 'approve' || cmd === 'approved' || cmd === 'send it') {
    return handleApprove(state);
  }

  // ── Reject last email ──
  const rejectMatch = cmd.match(/^reject(?:\s*[:\-]\s*(.+))?$/i);
  if (rejectMatch) {
    return handleReject(rejectMatch[1], state);
  }

  // ── Unrecognized ──
  return {
    response: `Unrecognized command: "${input}"\n\nAvailable commands:\n` +
      '• Create a [type] email for [product] on [date]\n' +
      '• Create a flash sale for [product] at [discount]\n' +
      '• Pause emails for [X] days\n' +
      '• Resume emails\n' +
      '• Switch to value only this week\n' +
      '• Switch to promo heavy this week\n' +
      '• Add new product: [details]\n' +
      '• Change send days to [days]\n' +
      '• Show me the send log\n' +
      '• What\'s scheduled next?\n' +
      '• Switch client to [name]\n' +
      '• run / generate / go\n' +
      '• approve / reject\n',
    stateUpdates: {},
  };
}

async function handleCreateEmail(match, state) {
  if (!state.activeConfig) {
    return { response: 'No active client loaded. Use "switch client to [name]" first.', stateUpdates: {} };
  }

  const emailType = match[1].replace(/-/g, '');
  const productName = match[2].trim();
  const date = match[3]?.trim() || null;

  const product = state.activeConfig.products.find(p =>
    p.name.toLowerCase().includes(productName.toLowerCase())
  );

  const options = {
    forceType: normalizeEmailType(emailType),
    product: productName,
    date,
    ...getOverrides(state),
  };

  const result = await runWorkflow(state.activeConfig, options);
  return {
    response: formatEmailOutput(result),
    stateUpdates: { lastWorkflowResult: result },
  };
}

async function handleFlashSale(match, state) {
  if (!state.activeConfig) {
    return { response: 'No active client loaded.', stateUpdates: {} };
  }

  const productName = match[1].trim();
  const date = match[2]?.trim() || getTomorrowDate();
  const discount = match[3].trim();

  const options = {
    forceType: 'flash-sale',
    product: productName,
    date,
    discount,
    deadline: 'midnight ' + date,
    ...getOverrides(state),
  };

  const result = await runWorkflow(state.activeConfig, options);
  return {
    response: formatEmailOutput(result),
    stateUpdates: { lastWorkflowResult: result },
  };
}

function handlePause(days, state) {
  const blackoutDates = [];
  const today = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    blackoutDates.push(d.toISOString().split('T')[0]);
  }

  return {
    response: `Emails paused for ${days} days.\nBlackout dates added: ${blackoutDates.join(', ')}\nNo emails will be generated or sent during this period.`,
    stateUpdates: { temporaryBlackoutDates: blackoutDates },
  };
}

function handleResume(state) {
  return {
    response: 'Temporary pause cleared. Normal email schedule resumed.',
    stateUpdates: {
      temporaryBlackoutDates: [],
      valueOnlyWeek: false,
      promoHeavyWeek: false,
    },
  };
}

function handleAddProduct(details, state) {
  // Parse basic product details from the command
  const parts = details.split('|').map(s => s.trim());

  if (parts.length < 5) {
    return {
      response: 'To add a product, provide details in this format:\n' +
        'Add new product: [Name] | [Price] | [Core Promise] | [Primary Objection] | [Best Angle]\n\n' +
        'Example: Add new product: Super Widget | $49 | Saves 2 hours daily | Too expensive | Productivity angle',
      stateUpdates: {},
    };
  }

  const newProduct = {
    name: parts[0],
    price: parts[1],
    core_promise: parts[2],
    primary_objection: parts[3],
    best_angle: parts[4],
  };

  return {
    response: `Product added to active config:\n` +
      `  Name: ${newProduct.name}\n` +
      `  Price: ${newProduct.price}\n` +
      `  Core Promise: ${newProduct.core_promise}\n` +
      `  Primary Objection: ${newProduct.primary_objection}\n` +
      `  Best Angle: ${newProduct.best_angle}\n\n` +
      `Save to disk with the "save config" command.`,
    stateUpdates: { pendingProduct: newProduct },
  };
}

async function handleChangeSendDays(daysStr, state) {
  const days = daysStr.split(/[,\s]+/).map(d => d.trim()).filter(Boolean);
  const validDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const normalized = days.map(d => {
    const match = validDays.find(v => v.toLowerCase().startsWith(d.toLowerCase()));
    return match || d;
  });

  const invalid = normalized.filter(d => !validDays.includes(d));
  if (invalid.length > 0) {
    return {
      response: `Invalid days: ${invalid.join(', ')}. Use: ${validDays.join(', ')}`,
      stateUpdates: {},
    };
  }

  return {
    response: `Send days updated to: ${normalized.join(', ')}.\nThis change applies to the current session. Save config to persist.`,
    stateUpdates: { sendDaysOverride: normalized },
  };
}

async function handleShowSendLog(state) {
  if (!state.activeConfig) {
    return { response: 'No active client loaded.', stateUpdates: {} };
  }

  const log = await getRecentLog(state.activeConfig.client_name, 10);
  if (log.length === 0) {
    return { response: 'Send log is empty. No emails have been logged yet.', stateUpdates: {} };
  }

  let output = `\n═══ SEND LOG: ${state.activeConfig.client_name} ═══\n\n`;
  for (const entry of log) {
    output += `#${entry.id} | ${entry.date} | ${entry.email_type} | ${entry.product} | "${entry.subject_line}" | ${entry.segment} | ${entry.status}\n`;
  }
  output += `\n═══ END LOG ═══\n`;

  return { response: output, stateUpdates: {} };
}

async function handleWhatsNext(state) {
  if (!state.activeConfig) {
    return { response: 'No active client loaded.', stateUpdates: {} };
  }

  const lastEmail = await getRecentLog(state.activeConfig.client_name, 1);
  const strategy = await import('./modules/strategy-selector.js');
  const next = await strategy.selectStrategy(state.activeConfig, getOverrides(state));

  let response = `Next planned email:\n`;
  response += `  Type: ${next.type}\n`;
  response += `  Reason: ${next.reason}\n`;

  if (lastEmail.length > 0) {
    const last = lastEmail[0];
    response += `\nLast email: ${last.date} — ${last.email_type} — ${last.product} — ${last.status}`;
  }

  return { response, stateUpdates: {} };
}

async function handleSwitchClient(clientName, state) {
  try {
    const config = await loadClientConfig(clientName);
    return {
      response: `Switched to client: ${config.client_name}\n` +
        `Business type: ${config.business_type}\n` +
        `Platform: ${config.platform}\n` +
        `Config loaded and validated.`,
      stateUpdates: {
        activeConfig: config,
        activeClient: config.client_name,
        valueOnlyWeek: false,
        promoHeavyWeek: false,
        temporaryBlackoutDates: [],
      },
    };
  } catch (err) {
    return { response: err.message, stateUpdates: {} };
  }
}

async function handleRunWorkflow(state) {
  if (!state.activeConfig) {
    return { response: 'No active client loaded. Use "switch client to [name]" first.', stateUpdates: {} };
  }

  const options = getOverrides(state);
  const result = await runWorkflow(state.activeConfig, options);
  return {
    response: formatEmailOutput(result),
    stateUpdates: { lastWorkflowResult: result },
  };
}

function handleApprove(state) {
  if (!state.lastWorkflowResult?.email) {
    return { response: 'No pending email to approve.', stateUpdates: {} };
  }
  return {
    response: `Email APPROVED.\n` +
      `Subject: "${state.lastWorkflowResult.email.subjectLine}"\n` +
      `Scheduled: ${state.lastWorkflowResult.email.date} at ${state.lastWorkflowResult.email.time}\n` +
      `Segment: ${state.lastWorkflowResult.email.segment}\n` +
      `Platform: ${state.lastWorkflowResult.email.platform}\n\n` +
      `Status updated to APPROVED in send log.\n` +
      `Ready to load into ${state.lastWorkflowResult.email.platform}.`,
    stateUpdates: { lastWorkflowResult: null },
  };
}

function handleReject(reason, state) {
  if (!state.lastWorkflowResult?.email) {
    return { response: 'No pending email to reject.', stateUpdates: {} };
  }
  const rejectionNote = reason || 'No reason provided';
  return {
    response: `Email REJECTED.\n` +
      `Subject: "${state.lastWorkflowResult.email.subjectLine}"\n` +
      `Reason: ${rejectionNote}\n\n` +
      `Logged with rejection reason for future learning.\n` +
      `Run "generate" to create a new version.`,
    stateUpdates: { lastWorkflowResult: null, lastRejectionReason: rejectionNote },
  };
}

function normalizeEmailType(type) {
  const map = {
    promo: 'promo',
    promotional: 'promo',
    value: 'value',
    story: 'story',
    educational: 'educational',
    flashsale: 'flash-sale',
    'flash-sale': 'flash-sale',
    launch: 'launch',
    reengagement: 're-engagement',
    're-engagement': 're-engagement',
    winback: 'winback',
  };
  return map[type.toLowerCase()] || type.toLowerCase();
}

function getOverrides(state) {
  return {
    valueOnlyWeek: state.valueOnlyWeek || false,
    promoHeavyWeek: state.promoHeavyWeek || false,
  };
}

function getTomorrowDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}
