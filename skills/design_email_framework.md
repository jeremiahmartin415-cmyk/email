# Designed Email Framework (Generic)

> Use this framework when writing designed HTML emails. These are full visual
> emails with images, buttons, sections, and brand styling — like a mini
> landing page that arrives in the inbox.

---

## Architecture

A designed email is assembled from **sections** — think of them as Lego bricks.
Each section has a type, background, content density, and purpose.

### Section Types

| Type | Description | Content Density |
|------|-------------|----------------|
| `hero` | Full-width image or gradient with overlay headline + CTA | Headline: max 8 words. Subhead: max 15 words. |
| `image_only` | Full-width image, no text overlay | Image only — no copy |
| `benefit_feature` | Icon or image + headline + short body + optional CTA | Headline: max 6 words. Body: max 2 sentences. |
| `social_proof` | Testimonial quote + name + optional star rating | Quote: max 2 sentences. |
| `product_grid` | 2-3 products side by side with image, name, price, CTA | Name + price + 1 line description per product |
| `text_over_image` | Background image with text overlay | Headline + max 2 sentences body |
| `bundle_offer` | Featured product or bundle with image, description, price, CTA | Headline + 2-3 sentence description + price |
| `side_by_side` | Image on one side, text on the other (stacks on mobile) | Headline: max 6 words. Body: max 3 sentences. |
| `testimonial` | Longer testimonial with avatar, name, and result | Quote: max 3 sentences. |

---

## Sequencing Rules

1. **Never stack two text-heavy sections back to back.** Alternate between visual-dominant and copy-dominant sections.
2. **Every email needs at least one full-width image break.**
3. **At least 60% of sections should be on white/light backgrounds.**
4. **Use 6–10 sections total, default to 8.**
5. **Must use at least 4 different section types** in any 8-section email.
6. **First section is always a hero.** Last section before footer is always a CTA-focused section.
7. **Social proof appears in the middle third** of the email, not at the top or very bottom.

---

## Content Rules

- **Headlines:** Max 8 words for hero, max 6 words for sections
- **Body copy:** Max 3 sentences per section
- **CTAs:** Styled buttons (never bare URLs). Use design profile CTA styling.
- **Images:** Always use CDN URLs from `assets.yaml`. Include alt text.
- **Product claims:** Only from `products.yaml`

---

## HTML Structure

Every designed email follows this structure:

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Subject</title>
  <!--[if mso]>...<![endif]-->
  <style>
    /* Reset styles */
    /* Brand typography */
    /* Section styles */
    /* CTA styles */
    /* Dark mode overrides */
    /* Responsive overrides */
  </style>
</head>
<body>
  <!-- Header: centred logo -->
  <!-- Section 1: Hero -->
  <!-- Section 2-N: Content sections -->
  <!-- Final section: CTA-focused -->
  <!-- Footer: logo + compliance links -->
</body>
</html>
```

---

## Email Client Compatibility

- Use tables for layout (not flexbox/grid)
- Inline critical styles
- CSS gradients don't render in Outlook — use solid fallback colour
- Test dark mode with `prefers-color-scheme: dark` media query
- Include `<!--[if mso]>` conditionals for Outlook spacing

---

## Mobile Responsive Rules

- Side-by-side sections stack vertically on mobile
- Font sizes bump up by 2px on screens < 480px
- CTA buttons must be at least 44x44px tap target
- Images scale to 100% width on mobile
- Reduce section padding on mobile

---

## Checklist Before Saving Draft

- [ ] 6–10 sections used
- [ ] At least 4 different section types
- [ ] No two text-heavy sections back to back
- [ ] At least one full-width image break
- [ ] 60%+ sections on light backgrounds
- [ ] All images use CDN URLs from `assets.yaml`
- [ ] All product claims from `products.yaml`
- [ ] CTA buttons styled per `design_profile.yaml`
- [ ] Dark mode fallbacks included
- [ ] Mobile responsive rules applied
- [ ] Footer includes unsubscribe + company address
