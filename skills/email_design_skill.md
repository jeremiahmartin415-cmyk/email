# Per-Brand Email Design Skill

> This is the per-brand design skill file. Load this before writing any designed
> email. It contains the exact design rules extracted from the brand's website.
>
> **IMPORTANT:** This is a starter template. You MUST iterate on this file:
> 1. Generate a test email
> 2. Open the HTML in a browser
> 3. Compare to the actual website
> 4. Note what's off
> 5. Add/refine rules here to fix it
> 6. Repeat until emails feel on-brand
>
> Expect 2-4 hours of iteration per brand for your first pass.

---

## Design Philosophy

Airy, modern, and approachable. Generous whitespace between sections. Clean
typography with a clear visual hierarchy. The email should feel like a natural
extension of the website — not a cheap knockoff.

---

## Colour Palette

Reference `brand_kit/design_profile.yaml` for exact hex values.

| Usage | Colour | When to Use |
|-------|--------|-------------|
| Primary background | `#FFFFFF` | Default for most sections |
| Secondary background | `#F5F5F5` | Alternate sections for rhythm |
| Accent | `#E9FE6D` | CTA buttons, highlights |
| Text primary | `#1A1A1A` | Headlines, body text |
| Text secondary | `#666666` | Subheadings, captions |
| Text muted | `#999999` | Fine print, metadata |
| Gradients | See design_profile.yaml | Max 1 gradient section per email |

---

## Typography Rules

| Element | Font | Size | Weight | Line Height |
|---------|------|------|--------|-------------|
| Hero headline | Georgia, serif | 36px | 700 | 1.25 |
| Section headline | Georgia, serif | 28px | 700 | 1.25 |
| Sub-headline | Georgia, serif | 20px | 700 | 1.25 |
| Body text | Poppins, sans-serif | 15px | 400 | 1.6 |
| Caption | Arial, sans-serif | 12px | 400 | 1.4 |
| CTA button text | Poppins, sans-serif | 14px | 600 | 1.0 |

**Fallback stacks matter** — email clients may not load custom fonts:
- Headlines: `Georgia, 'Times New Roman', serif`
- Body: `'Poppins', 'Helvetica Neue', Arial, sans-serif`

---

## CTA Button Specification

```css
.cta-button {
  background-color: #E9FE6D;
  color: #1A1A1A;
  border-radius: 30px;
  padding: 14px 32px;
  font-weight: 600;
  font-size: 14px;
  font-family: 'Poppins', 'Helvetica Neue', Arial, sans-serif;
  text-decoration: none;
  display: inline-block;
  text-align: center;
}
```

- Always append ` →` after CTA text (e.g., "Shop Now →")
- Centre-align all CTA buttons
- Min width: 200px
- Min tap target: 44x44px

---

## Section Library

### 1. Hero
- Full-width image OR gradient background
- Centred headline (max 8 words) + subheadline (max 15 words)
- CTA button below text
- Padding: 48px 24px

### 2. Image Only
- Full-width image, no text
- Max width: 600px
- Border-radius: 16px (if not full-bleed)
- Use for lifestyle/product photography

### 3. Benefit Feature
- Left-aligned icon or small image (64x64)
- Headline (max 6 words) + body (max 2 sentences)
- Optional CTA link (not button)
- Background: white or light grey

### 4. Social Proof
- Star rating (if applicable)
- Quote in italics (max 2 sentences)
- Customer name + location
- Light background or subtle gradient

### 5. Product Grid
- 2-3 products in a row (stacks on mobile)
- Each: image + name + price + mini CTA
- Product images: 280px max width, 1:1 aspect ratio

### 6. Text Over Image
- Background image with dark overlay (40-60% opacity)
- White text: headline + max 2 sentences
- CTA button with light styling

### 7. Bundle Offer
- Featured product image (left or top)
- Headline + 2-3 sentence description + price
- CTA button
- Often used as the primary conversion section

### 8. Side by Side
- Image on one side, text on the other
- Stacks on mobile (image first, then text)
- Headline: max 6 words. Body: max 3 sentences.

### 9. Testimonial
- Avatar image (64x64, circular)
- Quote (max 3 sentences)
- Name + title/result
- Subtle background differentiation

---

## Section Sequencing Rules

1. Always start with a **hero** section
2. Never stack two text-heavy sections consecutively
3. Alternate visual-dominant and copy-dominant sections
4. Social proof goes in the middle third of the email
5. Final content section should be CTA-focused (bundle_offer or hero variant)
6. Use at least 4 different section types per email
7. Max 1 gradient background per email
8. At least 60% of sections on white/light backgrounds

---

## Header & Footer

### Header
- Centred logo, max 180px wide
- 24px padding top and bottom
- White background
- No navigation links (this is email, not a website)

### Footer
- Centred logo (smaller, ~120px)
- Social media icon links (if provided in `assets.yaml`)
- Company address
- Unsubscribe link
- Privacy policy link
- Font: caption size, muted colour
- Background: white or very light grey

---

## Anti-Patterns (NEVER Do These)

1. **No dark section backgrounds** unless it's a text-over-image section
2. **No centred body text** — body copy is always left-aligned
3. **No walls of text** — max 3 sentences per section
4. **No bare URLs** — always wrap in a button or styled link
5. **No more than 3 bold phrases** per section
6. **No generic stock photo vibes** — only use brand assets from `assets.yaml`
7. **No tiny CTA buttons** — minimum 44x44px tap target
8. **No all-caps body text** — headlines can be sentence case, body is always sentence case
9. **No more than 2 CTA buttons per visible screen** on mobile
10. **No orphan sections** — every section should connect logically to the next

---

## Content Density Per Section Type

| Section | Headline Max | Body Max | CTA |
|---------|-------------|----------|-----|
| Hero | 8 words | 15 words (subhead) | 1 button |
| Image Only | None | None | None |
| Benefit Feature | 6 words | 2 sentences | Optional link |
| Social Proof | None | 2 sentences (quote) | None |
| Product Grid | Product name | 1 line description | Mini CTA per product |
| Text Over Image | 8 words | 2 sentences | 1 button |
| Bundle Offer | 6 words | 3 sentences | 1 button |
| Side by Side | 6 words | 3 sentences | Optional button |
| Testimonial | None | 3 sentences (quote) | None |
