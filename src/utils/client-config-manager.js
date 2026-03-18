import { readFile, writeFile, readdir } from 'fs/promises';
import { join } from 'path';
import { validateConfig } from './config-schema.js';

const CONFIGS_DIR = join(process.cwd(), 'configs');

/**
 * Load a client config by name. Returns the parsed config object.
 * Throws if config is missing or invalid.
 */
export async function loadClientConfig(clientName) {
  const filename = `${clientName.toLowerCase().replace(/\s+/g, '-')}.json`;
  const filepath = join(CONFIGS_DIR, filename);

  let raw;
  try {
    raw = await readFile(filepath, 'utf-8');
  } catch {
    throw new Error(`Client config not found: ${filepath}. Create the config file first.`);
  }

  const config = JSON.parse(raw);
  const errors = validateConfig(config);

  if (errors.length > 0) {
    throw new Error(
      `STOP — Client config for "${clientName}" has missing or invalid fields:\n` +
      errors.map(e => `  • ${e}`).join('\n') +
      '\n\nFix these before generating any email.'
    );
  }

  return config;
}

/**
 * List all available client configs.
 */
export async function listClients() {
  try {
    const files = await readdir(CONFIGS_DIR);
    return files
      .filter(f => f.endsWith('.json'))
      .map(f => f.replace('.json', ''));
  } catch {
    return [];
  }
}

/**
 * Save/update a client config.
 */
export async function saveClientConfig(config) {
  const filename = `${config.client_name.toLowerCase().replace(/\s+/g, '-')}.json`;
  const filepath = join(CONFIGS_DIR, filename);
  await writeFile(filepath, JSON.stringify(config, null, 2), 'utf-8');
  return filepath;
}

/**
 * Add a product to an existing client config.
 */
export async function addProduct(clientName, product) {
  const config = await loadClientConfig(clientName);
  config.products.push(product);
  await saveClientConfig(config);
  return config;
}

/**
 * Update sending rules for a client.
 */
export async function updateSendingRules(clientName, updates) {
  const config = await loadClientConfig(clientName);
  Object.assign(config.sending, updates);
  await saveClientConfig(config);
  return config;
}
