# STORMING Ideation Engine

## Description
Run a structured ad ideation session using the STORMING framework (Swipes, Templates, Organic, Research/Comments, Matrix, Internal Vectors, New Styles, Gambits) to generate 20-30+ tagged ad ideas as a professional XLSX spreadsheet. Use this skill whenever the user wants to brainstorm ad ideas, run an ideation session, generate hooks or angles, fill an ad idea pipeline, or do creative strategy ideation. Trigger when the user says 'brainstorm ads for', 'I need ad ideas', 'run a STORMING session', 'ideation for [brand]', 'generate ad concepts', 'help me come up with ads', or 'ad sprint ideation'. Also trigger when the user mentions needing ideas across awareness levels, diversifying ad angles, or preparing concepts for a writing sprint. Do NOT trigger for full ad copywriting, ad account analysis without ideation, or lead enrichment.

## Summary
Generate 20-30+ high-quality ad ideas using the STORMING framework, tagged by source, awareness level, and idea type — delivered as a clean XLSX spreadsheet ready to feed into an ad writing sprint.

---

## The STORMING Framework

STORMING is an 8-source ideation method designed to diversify your ad ideas so you're not pulling from the same well every time. Each source forces a different type of thinking, which leads to a wider variety of concepts and a higher hit rate in the ad account.

### The 8 sources:

* **S — Swipes**: Steal proven ideas from competitors and adjacent niches
* **T — Templates**: Apply proven high-converting ad structures (paradoxical questions, quiz openers, listicles, etc.)
* **O — Organic**: Repurpose viral hooks from TikTok/Instagram into ad concepts
* **R — Research & Comments**: Mine ad comments, forums, and reviews for high-signal ideas
* **M — Matrix**: Cross-reference product benefits × audience segments × emotions to find untapped angles
* **I — Internal Vectors**: Use pattern detection on winning/losing ads to surface what's actually working
* **N — New Styles**: Test emerging creative formats (AI animation, claymation, stick figures, trending visual styles)
* **G — Gambits**: Wildcard ideas from your own intuition and creative instinct

---

## When to use this skill

* User wants to brainstorm or generate ad ideas/concepts for a brand or client
* User mentions STORMING, ideation sessions, ad sprints, or building an idea pipeline
* User needs to diversify their ad angles or come up with fresh concepts
* User is preparing a batch of ideas before writing ads
* User wants ideas organized by awareness level and source

---

## Inputs

The skill is flexible on inputs. Accept whatever the user provides and work with it:

### Required (minimum)

* **Brand/product info**: What the brand sells, who the target audience is, and the core value proposition. This can come from the user describing it, pasting it, or uploading a doc.

### Optional (improves output quality significantly)

* **Winning ads**: Pasted text, uploaded CSV, or uploaded document containing past winning ads for this brand. These are used for the Internal Vectors source and as style reference.
* **Winning hooks**: A list of hooks that have historically performed well.
* **Competitor info**: Names or examples of competitor ads to inform the Swipes source.
* **Ad account context**: What's currently running, what's been tested, what awareness levels are missing.
* **Niche/vertical**: The specific market (e.g., DTC skincare, B2B SaaS, supplements).

If the user doesn't provide winning ads or hooks, the skill should still work — just note that Internal Vectors and hook-based ideation will be less targeted without them.

---

## Workflow

### Step 1: Gather context

Before generating ideas, make sure you have enough to work with. At minimum you need:

1. What the brand/product is
2. Who the target customer is
3. The core benefit or value proposition

If any of these are missing, ask. If the user has uploaded files, read them first (use the file-reading skill if needed).

If the user has provided winning ads, analyze them briefly to extract:

* Common hooks/angles that appear in winners
* Awareness levels the winners target
* Emotional triggers and proof points used
* Any obvious gaps or underrepresented angles

### Step 2: Define the awareness level split

Before ideating, decide the mix. Default to a 60/40 split unless the user specifies otherwise:

* **60% Unaware / Problem Aware** — these have more creative variety and tend to scale better
* **40% Solution Aware / Product Aware** — these convert well but have less creative range

So for a 30-idea batch: ~18 unaware/problem-aware and ~12 solution/product-aware.

Present this split to the user and adjust if they want a different ratio.

The five awareness levels for reference:

1. **Unaware** — doesn't know they have a problem
2. **Problem Aware** — knows the problem, doesn't know solutions exist
3. **Solution Aware** — knows solutions exist, doesn't know your product
4. **Product Aware** — knows your product, hasn't bought yet
5. **Most Aware** — knows your product well, just needs a push (usually discounts/urgency — lower priority for ideation)

### Step 3: Run through all 8 STORMING sources

Work through each source one at a time, generating 3-5 ideas per source. For each idea, capture:

* **The idea itself** (a 1-2 sentence concept brief)
* **A suggested hook** (the first 1-2 lines of the ad)
* **Which STORMING source** it came from
* **The awareness level** it targets
* **The idea type** (angle, emotion, proof point, format, etc.)
* **Any notes** on creative execution

Here's how to approach each source:

#### S — Swipes
Think about what competitors and adjacent DTC/direct-response brands are doing. If the user provided competitor examples, riff on those. If not, draw on common high-performing patterns in the niche.

* What angles are competitors hitting that this brand could adapt?
* What's working in adjacent niches that hasn't been tried here?

#### T — Templates
Apply proven ad structures to this brand's product/message:

* Paradoxical question opener ("Why do the healthiest people never diet?")
* Quiz/interactive opener ("Take this 10-second quiz to find your...")
* Listicle ("5 things I wish I knew before...")
* Problem-agitate-solution
* Before/after transformation
* Myth-busting ("You've been told X. Here's why that's wrong.")
* Testimonial/story lead
* "I tested X so you don't have to"

#### O — Organic
Think about viral TikTok/Instagram hooks and formats that would resonate with the target audience. What trending content styles could be repurposed into ads?

* Trending audio/format adaptations
* "Day in my life" or routine hooks
* Hot take / controversial opinion formats
* "Things that just make sense" or "POV:" style hooks

#### R — Research & Comments
What are real people saying? Think about:

* Common objections or complaints in the niche
* Highly-engaged comments on competitor ads
* Forum discussions (Reddit, niche communities)
* Product review language that could become ad copy
* Customer questions that reveal unmet needs

#### M — Matrix
Cross-reference dimensions to find untapped combinations:

* Product benefits × audience segments (e.g., "convenience" × "busy moms")
* Emotions × use cases (e.g., "frustration" × "morning routine")
* Pain points × seasons/moments (e.g., "skin breakouts" × "wedding season")

Generate a quick mental matrix and pull out the most interesting intersections.

#### I — Internal Vectors
If winning ads were provided, analyze patterns:

* What hooks/angles appear repeatedly in winners?
* What's the common emotional thread?
* What's conspicuously absent that could be tested?
* What patterns exist in losers that should be avoided?

If no winning ads were provided, use your understanding of the niche to hypothesize what patterns likely work and generate ideas that test different vectors.

#### N — New Styles
What emerging creative formats could this brand test?

* AI-generated visual styles (Pixar-style, claymation, animation)
* Stick figure explainers
* Split-screen comparisons
* Text-on-screen with trending music
* "Ugly" ad formats (low production, raw/authentic feel)
* Interactive or carousel formats

#### G — Gambits
Wildcard time. Come up with 3-5 creative swings — ideas that don't fit neatly into any source but feel like they could hit:

* Unexpected angles or metaphors
* Contrarian takes
* Cultural moment tie-ins
* Humor or absurdity plays
* Ideas that make you think "this is either brilliant or terrible"

### Step 4: Compile and organize

After running all 8 sources, you should have 24-40 raw ideas. Compile them and do a quality pass:

* Remove obvious duplicates or near-duplicates
* Make sure the awareness level split is roughly on target
* Ensure there's genuine variety across sources (not all ideas sounding the same)
* Strengthen any weak hooks

### Step 5: Build the XLSX output

Create a professional spreadsheet using openpyxl with these columns:

| Column | Description |
|--------|-------------|
| # | Idea number (sequential) |
| Idea | 1-2 sentence concept brief describing the ad idea |
| Hook | The suggested opening 1-2 lines |
| Source | Which STORMING letter (S, T, O, R, M, I, N, or G) |
| Source Name | Full source name (Swipes, Templates, Organic, etc.) |
| Awareness Level | Unaware, Problem Aware, Solution Aware, Product Aware |
| Idea Type | Angle, emotion, proof, format, story, comparison, etc. |
| Notes | Execution notes, creative direction, or context |

#### Formatting requirements

* Use Arial font throughout
* Bold header row with a dark fill (dark navy/charcoal) and white text
* Freeze the top row
* Alternate row shading (light gray / white) for readability
* Color-code the Source column by STORMING letter:
  * S = light blue fill
  * T = light green fill
  * O = light purple fill
  * R = light orange fill
  * M = light yellow fill
  * I = light red/pink fill
  * N = light teal fill
  * G = light gold fill
* Auto-size columns, but cap the Idea and Hook columns at ~60 characters width and enable text wrapping
* Add a second sheet called "Session Summary" with:
  * Brand name
  * Date generated
  * Total ideas
  * Awareness level breakdown (count per level)
  * Source breakdown (count per STORMING letter)
  * Any notes about gaps or recommended next steps

#### File output

* Save to `/home/claude/storming_ideation.xlsx`
* Copy to `/mnt/user-data/outputs/storming_ideation_[brand_name].xlsx`
* Present the file to the user

### Step 6: Present summary

After delivering the file, provide a brief chat summary:

* Total ideas generated
* Awareness level split
* Which STORMING sources produced the most ideas
* 2-3 "top picks" — the ideas you think have the highest potential
* Any recommendations for the writing phase (e.g., "You're light on solution-aware ideas — consider adding more in your next sprint")

---

## Important principles

* **Variety is the goal.** The whole point of STORMING is to avoid pulling from the same source repeatedly. If all 30 ideas sound the same, something went wrong.
* **Hooks matter most.** Spend extra effort on the Hook column — a mediocre idea with a great hook will outperform a great idea with a mediocre hook.
* **Good enough beats perfect.** This is ideation, not final copy. Ideas should be clear and directional, not polished ad scripts.
* **10-20% of ideas will win.** That's the baseline. The user should not expect every idea to be a winner — the volume and variety is what creates winners.
* **The user's intuition matters.** If they push back on an idea or want more of a certain type, adjust. They know their account better than you do.
