/**
 * MODULE 4: DESIGN FORMATTER
 * Applies the correct visual format based on client config.
 * Outputs either clean plain text or HTML-formatted email.
 * Never over-designs. Clean beats clever.
 */

/**
 * Determine the format to use based on config and email type.
 *
 * @param {object} config - Client config
 * @param {string} emailType - promo | value | flash-sale | etc.
 * @returns {{ format: string, reason: string }}
 */
export function decideFormat(config, emailType) {
  const pref = config.design.format;

  if (pref === 'plain-text') {
    return { format: 'plain-text', reason: 'Client config specifies plain text for all emails.' };
  }
  if (pref === 'designed') {
    return { format: 'designed', reason: 'Client config specifies designed format for all emails.' };
  }
  if (pref === 'hybrid') {
    const promoTypes = ['promo', 'flash-sale', 'launch'];
    if (promoTypes.includes(emailType)) {
      return { format: 'designed', reason: 'Hybrid config — using designed format for promo-type email.' };
    }
    return { format: 'plain-text', reason: 'Hybrid config — using plain text for value-type email.' };
  }

  // Default fallback
  return { format: 'plain-text', reason: 'Design preference unclear — defaulting to plain text.' };
}

/**
 * Apply formatting to the email body.
 *
 * @param {string} body - Raw email body text
 * @param {object} config - Client config
 * @param {string} format - 'plain-text' or 'designed'
 * @param {object} emailMeta - { subjectLine, emailType, product }
 * @returns {string} Formatted email
 */
export function applyFormatting(body, config, format, emailMeta = {}) {
  if (format === 'plain-text') {
    return formatPlainText(body, config);
  }
  return formatDesigned(body, config, emailMeta);
}

function formatPlainText(body, config) {
  // Clean line breaks, proper spacing
  let formatted = body
    .replace(/\n{3,}/g, '\n\n')  // No more than double line breaks
    .trim();

  // Replace [LINK] with text-based CTA link
  formatted = formatted.replace(/\[LINK\]/g, '{{cta_url}}');

  // Add footer
  const footer = [
    '',
    '---',
    config.design?.footer || '',
    '',
    'You received this email because you subscribed to our list.',
    'Unsubscribe: {{unsubscribe_url}}',
  ].filter(Boolean).join('\n');

  return formatted + '\n' + footer;
}

function formatDesigned(body, config, emailMeta) {
  const design = config.design || {};
  const colors = design.brand_colors || { primary: '#000000', secondary: '#ffffff' };
  const primaryColor = typeof colors === 'object' ? (colors.primary || '#000000') : colors;
  const buttonStyle = design.button_style || 'rounded';
  const imageUsage = design.image_usage || 'no-images';

  const buttonRadius = buttonStyle === 'rounded' ? '6px' : '0';
  const buttonHtml = buttonStyle === 'text-link-only'
    ? '<a href="{{cta_url}}" style="color: ' + primaryColor + '; text-decoration: underline; font-weight: bold;">Click here →</a>'
    : `<a href="{{cta_url}}" style="display: inline-block; background-color: ${primaryColor}; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: ${buttonRadius}; font-weight: bold; font-size: 16px;">Get Started →</a>`;

  // Convert body text to HTML paragraphs
  const bodyHtml = body
    .split('\n\n')
    .map(para => {
      para = para.trim();
      if (!para) return '';
      if (para.startsWith('→ ') || para.startsWith('[LINK]')) {
        return `<p style="text-align: center; margin: 24px 0;">${buttonHtml}</p>`;
      }
      if (para.startsWith('P.S.')) {
        return `<p style="font-style: italic; color: #555; margin-top: 24px;">${escapeHtml(para).replace(/\[LINK\]/g, buttonHtml)}</p>`;
      }
      return `<p style="margin: 0 0 16px 0; line-height: 1.6;">${escapeHtml(para).replace(/\[LINK\]/g, buttonHtml)}</p>`;
    })
    .filter(Boolean)
    .join('\n');

  // Hero image
  let heroHtml = '';
  if (imageUsage === 'hero-image' || imageUsage === 'product-images') {
    heroHtml = `
    <div style="text-align: center; margin-bottom: 24px;">
      <img src="{{hero_image_url}}" alt="${emailMeta.product?.name || 'Hero'}" style="max-width: 100%; height: auto; border-radius: 4px;" />
    </div>`;
  }

  // Header
  const headerHtml = design.header
    ? `<div style="text-align: center; padding: 20px 0; border-bottom: 2px solid ${primaryColor};">
        <h1 style="margin: 0; font-size: 20px; color: ${primaryColor};">${escapeHtml(design.header)}</h1>
       </div>`
    : '';

  // Footer
  const footerContent = design.footer || config.client_name;
  const footerHtml = `
    <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 32px; font-size: 12px; color: #888; text-align: center;">
      <p>${escapeHtml(footerContent)}</p>
      <p>You received this email because you subscribed to our list.</p>
      <p><a href="{{unsubscribe_url}}" style="color: #888;">Unsubscribe</a></p>
    </div>`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(emailMeta.subjectLine || '')}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 32px;">
    ${headerHtml}
    ${heroHtml}
    <div style="font-size: 16px; color: #333; line-height: 1.6;">
      ${bodyHtml}
    </div>
    ${footerHtml}
  </div>
</body>
</html>`;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
