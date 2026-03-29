# Plain Text Email Framework

> Use this framework when writing plain text emails. These emails look like
> personal messages from a real person — no images, no fancy HTML, just text
> with basic **bold** and *italic* formatting.

---

## Structure

```
[Opening — persona greeting]

[Hook — 1-2 sentences from the angle]

[Story/Proof — 2-3 short paragraphs, max 3 sentences each]

[Mid-body CTA]
>> Shop Now <<
https://yoursite.com/product

[Bridge — 1 more paragraph building desire]

[Closing CTA]
>> Try It Risk-Free <<
https://yoursite.com/product

[Sign-off]
To your health,
Dr. Jane Smith
[Brand]

P.S. [Optional — urgency or restate the hook]
```

---

## Rules

### Word Count
- **Body only:** 150–320 words
- Do NOT count the sign-off or P.S. in the word count

### Paragraphs
- 1–3 sentences max per paragraph
- No walls of text
- Single line break between paragraphs

### CTAs
- **Exactly two CTAs:** one mid-body, one before sign-off
- **Format:** `>> CTA Text <<` on its own line
- **URL:** Bare URL on the next line immediately after the CTA
- **CTA text:** Action-oriented, 2-5 words (e.g., "Shop Now", "Try It Risk-Free", "Get Yours Today")

### Sign-off
- Always use the exact sign-off from `brand_kit/voice.yaml`
- Consistency builds trust — never vary the sign-off

### P.S. Section
- Optional — use when you have urgency or want to restate the hook
- Max 2 sentences
- Never longer than 2 sentences (this hurts CTR)

### Formatting
- Use **bold** for emphasis (sparingly — max 3 bold phrases per email)
- Use *italic* for conversational asides
- No headers, no bullet lists, no dividers
- It should read like a personal email, not a newsletter

### Opening
- Always use the persona greeting from `voice.yaml`
- First sentence after greeting is the hook — make it count

### Tone
- Match the tone rules in `voice.yaml`
- Read at grade 8 level
- Use contractions
- Be specific — numbers and details beat vague claims

---

## Checklist Before Saving Draft

- [ ] Word count is 150–320
- [ ] No paragraph exceeds 3 sentences
- [ ] Exactly 2 CTAs present
- [ ] CTAs use `>> text <<` format with URL on next line
- [ ] Sign-off matches `voice.yaml` exactly
- [ ] No banned words from `voice.yaml`
- [ ] All product claims match `products.yaml`
- [ ] All URLs are from `products.yaml` or `assets.yaml`
- [ ] P.S. is 2 sentences or fewer (if included)
