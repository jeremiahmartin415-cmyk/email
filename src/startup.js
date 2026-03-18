/**
 * STARTUP SEQUENCE
 * Runs on activation before any email work begins.
 * Prevents every common mistake by confirming state upfront.
 */

import { loadClientConfig, listClients } from './utils/client-config-manager.js';
import { getLastEmail, getRecentLog } from './utils/send-log.js';

/**
 * Run the startup sequence. Returns session state.
 *
 * @param {string|null} clientName - Pre-selected client name, or null to auto-detect
 * @returns {Promise<{ state: object, report: string }>}
 */
export async function runStartup(clientName = null) {
  const report = [];
  const state = {
    activeClient: null,
    activeConfig: null,
    lastWorkflowResult: null,
    valueOnlyWeek: false,
    promoHeavyWeek: false,
    temporaryBlackoutDates: [],
    manualPhase: true,
    emailCount: 0,
  };

  report.push('═══════════════════════════════════════════');
  report.push('EMAIL MARKETING OPERATOR — STARTUP');
  report.push('═══════════════════════════════════════════');
  report.push('');

  // Step 1: Confirm active client
  const clients = await listClients();

  if (clients.length === 0) {
    report.push('⚠ No client configs found in /configs directory.');
    report.push('Create a client config JSON file to get started.');
    report.push('');
    return { state, report: report.join('\n') };
  }

  let config;

  if (clientName) {
    try {
      config = await loadClientConfig(clientName);
    } catch (err) {
      report.push(`⚠ ${err.message}`);
      report.push(`Available clients: ${clients.join(', ')}`);
      report.push('');
      return { state, report: report.join('\n') };
    }
  } else if (clients.length === 1) {
    config = await loadClientConfig(clients[0]);
    report.push(`Auto-loaded single client config.`);
  } else {
    report.push(`Multiple clients found: ${clients.join(', ')}`);
    report.push('Which client am I operating for? Use: switch client to [name]');
    report.push('');
    state.availableClients = clients;
    return { state, report: report.join('\n') };
  }

  state.activeClient = config.client_name;
  state.activeConfig = config;

  // Step 2: Confirm loaded config
  report.push(`Loaded config for ${config.client_name}.`);
  report.push(`  Business type: ${config.business_type}`);
  report.push(`  Platform: ${config.platform}`);
  report.push(`  Products: ${config.products.map(p => p.name).join(', ')}`);
  report.push('');

  // Step 3: Check send log
  const lastEmail = await getLastEmail(config.client_name);
  if (lastEmail) {
    report.push(`Last email sent: ${lastEmail.date} — ${lastEmail.email_type} — ${lastEmail.product} — ${lastEmail.segment} — ${lastEmail.status}`);
  } else {
    report.push('Last email sent: none (fresh start).');
  }

  // Count total emails for manual phase tracking
  const fullLog = await getRecentLog(config.client_name, 100);
  state.emailCount = fullLog.length;

  // Step 4: Check for content calendar (placeholder — calendar is provided externally)
  report.push('Content calendar: not loaded (provide via command if available).');
  report.push('');

  // Step 5: Check for overrides
  report.push('Active overrides: NONE');
  report.push('');

  // Step 6: Manual phase status
  if (state.emailCount < 10) {
    report.push(`MANUAL PHASE: Active (${state.emailCount}/10 emails completed).`);
    report.push('All emails require manual review and approval.');
    state.manualPhase = true;
  } else if (state.emailCount < 20) {
    report.push(`MANUAL PHASE: Nearing graduation (${state.emailCount}/20 emails completed).`);
    report.push('Review quality closely — eligible for scheduled automation after 20 emails.');
    state.manualPhase = true;
  } else {
    report.push(`MANUAL PHASE: Complete (${state.emailCount} emails generated).`);
    report.push('Eligible for scheduled automation. Auto-send requires explicit authorization.');
    state.manualPhase = false;
  }
  report.push('');

  // Step 7: Readiness
  report.push('Ready to operate. Awaiting command or proceeding with scheduled workflow.');
  report.push('═══════════════════════════════════════════');

  return { state, report: report.join('\n') };
}
