/**
 * Client Config Schema — defines all required and optional fields
 * for an email marketing client configuration.
 */

export const REQUIRED_FIELDS = [
  'client_name',
  'business_type',
  'platform',
  'brand_voice.tone',
  'brand_voice.sentence_length',
  'brand_voice.preferred_words',
  'brand_voice.banned_words',
  'products',
  'strategy.value_to_promo_ratio',
  'strategy.max_promo_per_week',
  'strategy.cta_style',
  'strategy.urgency_usage',
  'strategy.allowed_email_types',
  'design.format',
  'sending.send_days',
  'sending.send_times',
  'sending.segments',
  'sending.frequency_cap',
];

export const VALID_BUSINESS_TYPES = ['ecommerce', 'digital-products', 'agency-service'];
export const VALID_PLATFORMS = ['klaviyo', 'mailchimp', 'convertkit'];
export const VALID_CTA_STYLES = ['soft', 'direct', 'urgency-based', 'mixed'];
export const VALID_URGENCY = ['never', 'sparingly', 'when-justified'];
export const VALID_EMAIL_TYPES = [
  'promo', 'value', 'story', 'educational',
  'flash-sale', 'launch', 're-engagement', 'winback',
];
export const VALID_FORMATS = ['plain-text', 'designed', 'hybrid'];
export const VALID_BUTTON_STYLES = ['rounded', 'square', 'text-link-only'];

/**
 * Resolve a dotted path on an object.
 */
function getNestedValue(obj, path) {
  return path.split('.').reduce((curr, key) => (curr ? curr[key] : undefined), obj);
}

/**
 * Validate a client config object. Returns an array of error strings.
 * Empty array means valid.
 */
export function validateConfig(config) {
  const errors = [];

  for (const field of REQUIRED_FIELDS) {
    const val = getNestedValue(config, field);
    if (val === undefined || val === null || val === '') {
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (config.business_type && !VALID_BUSINESS_TYPES.includes(config.business_type)) {
    errors.push(`Invalid business_type: "${config.business_type}". Must be one of: ${VALID_BUSINESS_TYPES.join(', ')}`);
  }

  if (config.platform && !VALID_PLATFORMS.includes(config.platform.toLowerCase())) {
    errors.push(`Invalid platform: "${config.platform}". Must be one of: ${VALID_PLATFORMS.join(', ')}`);
  }

  if (config.strategy?.cta_style && !VALID_CTA_STYLES.includes(config.strategy.cta_style)) {
    errors.push(`Invalid CTA style: "${config.strategy.cta_style}". Must be one of: ${VALID_CTA_STYLES.join(', ')}`);
  }

  if (config.strategy?.urgency_usage && !VALID_URGENCY.includes(config.strategy.urgency_usage)) {
    errors.push(`Invalid urgency usage: "${config.strategy.urgency_usage}". Must be one of: ${VALID_URGENCY.join(', ')}`);
  }

  if (config.design?.format && !VALID_FORMATS.includes(config.design.format)) {
    errors.push(`Invalid design format: "${config.design.format}". Must be one of: ${VALID_FORMATS.join(', ')}`);
  }

  if (config.products && Array.isArray(config.products)) {
    config.products.forEach((product, i) => {
      if (!product.name) errors.push(`Product ${i + 1}: missing name`);
      if (!product.price) errors.push(`Product ${i + 1}: missing price`);
      if (!product.core_promise) errors.push(`Product ${i + 1}: missing core_promise`);
      if (!product.primary_objection) errors.push(`Product ${i + 1}: missing primary_objection`);
      if (!product.best_angle) errors.push(`Product ${i + 1}: missing best_angle`);
    });
  }

  if (config.strategy?.allowed_email_types && Array.isArray(config.strategy.allowed_email_types)) {
    for (const t of config.strategy.allowed_email_types) {
      if (!VALID_EMAIL_TYPES.includes(t)) {
        errors.push(`Invalid email type in allowed list: "${t}"`);
      }
    }
  }

  return errors;
}
