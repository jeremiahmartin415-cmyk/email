import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

const LOGS_DIR = join(process.cwd(), 'logs');

function getLogPath(clientName) {
  return join(LOGS_DIR, `${clientName.toLowerCase().replace(/\s+/g, '-')}-send-log.json`);
}

/**
 * Read the send log for a client. Returns an array of log entries.
 */
export async function readSendLog(clientName) {
  const path = getLogPath(clientName);
  try {
    const raw = await readFile(path, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Append an entry to the send log.
 */
export async function logEntry(clientName, entry) {
  const log = await readSendLog(clientName);
  const record = {
    id: log.length + 1,
    date: new Date().toISOString().split('T')[0],
    timestamp: new Date().toISOString(),
    client_name: clientName,
    email_type: entry.email_type,
    product: entry.product || 'N/A',
    subject_line: entry.subject_line,
    segment: entry.segment,
    send_time: entry.send_time,
    status: entry.status, // approved | pending | rejected | sent
    rejection_reason: entry.rejection_reason || null,
    edits_made: entry.edits_made || null,
  };
  log.push(record);
  await writeFile(getLogPath(clientName), JSON.stringify(log, null, 2), 'utf-8');
  return record;
}

/**
 * Get the last N entries from the send log.
 */
export async function getRecentLog(clientName, count = 5) {
  const log = await readSendLog(clientName);
  return log.slice(-count);
}

/**
 * Get the last email entry.
 */
export async function getLastEmail(clientName) {
  const log = await readSendLog(clientName);
  return log.length > 0 ? log[log.length - 1] : null;
}

/**
 * Check how many promo emails were sent this week.
 */
export async function getPromoCountThisWeek(clientName) {
  const log = await readSendLog(clientName);
  const now = new Date();
  const dayOfWeek = now.getDay();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  weekStart.setHours(0, 0, 0, 0);

  return log.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= weekStart &&
      (entry.email_type === 'promo' || entry.email_type === 'flash-sale') &&
      (entry.status === 'sent' || entry.status === 'approved' || entry.status === 'pending');
  }).length;
}

/**
 * Check how many emails a segment received this week.
 */
export async function getSegmentFrequencyThisWeek(clientName, segment) {
  const log = await readSendLog(clientName);
  const now = new Date();
  const dayOfWeek = now.getDay();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  weekStart.setHours(0, 0, 0, 0);

  return log.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= weekStart &&
      entry.segment === segment &&
      (entry.status === 'sent' || entry.status === 'approved' || entry.status === 'pending');
  }).length;
}

/**
 * Check if a product was promoted in the last N days.
 */
export async function wasProductRecentlyPromoted(clientName, productName, days = 7) {
  const log = await readSendLog(clientName);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  return log.some(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= cutoff &&
      entry.product === productName &&
      (entry.email_type === 'promo' || entry.email_type === 'flash-sale');
  });
}

/**
 * Update the status of the last log entry.
 */
export async function updateLastEntryStatus(clientName, status, extra = {}) {
  const log = await readSendLog(clientName);
  if (log.length === 0) return null;
  Object.assign(log[log.length - 1], { status, ...extra });
  await writeFile(getLogPath(clientName), JSON.stringify(log, null, 2), 'utf-8');
  return log[log.length - 1];
}
