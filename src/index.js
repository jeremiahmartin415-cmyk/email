#!/usr/bin/env node

/**
 * EMAIL MARKETING OPERATOR — Main Entry Point
 *
 * Autonomous email marketing operator that creates, writes, formats,
 * schedules, and delivers conversion-focused emails for agency clients.
 *
 * Usage:
 *   node src/index.js                  — Interactive mode (startup + command loop)
 *   node src/index.js --client [name]  — Start with specific client
 *   node src/index.js --run            — Run workflow immediately
 */

import { createInterface } from 'readline';
import { runStartup } from './startup.js';
import { executeCommand } from './commands.js';

const args = process.argv.slice(2);
const clientArg = args.includes('--client') ? args[args.indexOf('--client') + 1] : null;
const autoRun = args.includes('--run');

async function main() {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║   AUTONOMOUS EMAIL MARKETING OPERATOR v1.0       ║');
  console.log('║   Ready to create, write, and deliver emails.    ║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log('');

  // Run startup sequence
  const { state, report } = await runStartup(clientArg);
  console.log(report);
  console.log('');

  // If --run flag, execute workflow immediately and exit
  if (autoRun && state.activeConfig) {
    const result = await executeCommand('run', state);
    console.log(result.response);
    Object.assign(state, result.stateUpdates);
    return;
  }

  // Interactive command loop
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '\n📧 operator> ',
  });

  rl.prompt();

  rl.on('line', async (line) => {
    const input = line.trim();

    if (!input) {
      rl.prompt();
      return;
    }

    if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
      console.log('\nOperator shutting down. All actions logged.\n');
      rl.close();
      return;
    }

    if (input.toLowerCase() === 'help') {
      printHelp();
      rl.prompt();
      return;
    }

    if (input.toLowerCase() === 'status') {
      printStatus(state);
      rl.prompt();
      return;
    }

    try {
      const result = await executeCommand(input, state);
      console.log(result.response);
      Object.assign(state, result.stateUpdates);
    } catch (err) {
      console.error(`Error: ${err.message}`);
    }

    rl.prompt();
  });

  rl.on('close', () => {
    process.exit(0);
  });
}

function printHelp() {
  console.log(`
═══════════════════════════════════════════
OPERATOR COMMANDS
═══════════════════════════════════════════

EMAIL GENERATION:
  run / generate / go          Run the full workflow for today's email
  create a [type] email        Generate a specific email type
    for [product] on [date]
  create a flash sale for      Generate a flash sale email
    [product] at [discount]

APPROVAL:
  approve / send it            Approve the pending email
  reject [: reason]            Reject with optional reason

SCHEDULE CONTROL:
  pause emails for [X] days    Add blackout days
  resume emails                Clear temporary pauses
  switch to value only         Value-only emails this week
  switch to promo heavy        Increase promo ratio this week
  change send days to [days]   Update send schedule

CLIENT MANAGEMENT:
  switch client to [name]      Load a different client
  add new product: [details]   Add product (Name|Price|Promise|Objection|Angle)

INFO:
  show me the send log         View recent send history
  what's scheduled next?       See next planned email
  status                       Current session state
  help                         This help text

  exit / quit                  Shut down operator
═══════════════════════════════════════════
`);
}

function printStatus(state) {
  console.log(`
───────────────────────────────────────────
SESSION STATUS
───────────────────────────────────────────
Active client: ${state.activeClient || 'NONE'}
Platform: ${state.activeConfig?.platform || 'N/A'}
Manual phase: ${state.manualPhase ? 'YES' : 'NO (graduated)'}
Emails generated: ${state.emailCount || 0}
Value-only week: ${state.valueOnlyWeek ? 'YES' : 'no'}
Promo-heavy week: ${state.promoHeavyWeek ? 'YES' : 'no'}
Temporary blackouts: ${state.temporaryBlackoutDates?.length || 0} days
Pending email: ${state.lastWorkflowResult ? 'YES — awaiting approval' : 'none'}
───────────────────────────────────────────
`);
}

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
