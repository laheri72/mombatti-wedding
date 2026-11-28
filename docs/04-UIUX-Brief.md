# 04 — UI/UX Design Brief: “The Living Card”

**Version:** 2.0 · 28 November 2026  
**Design thesis:** The website is the printed ruby-and-gold invitation, unfolded into an elegant digital experience.

---

## 1. Creative direction

The supplied invitation already has a distinctive visual identity. The website should extend it, not replace it with a generic blush-pink wedding theme.

**Keywords:** regal · warm · personal · Fatemi-inspired ornament · ruby · parchment · heirloom · cinematic but restrained.

The key visual moment is the transition from a sealed invitation envelope to the full card. Everything after that should feel like turning through the same invitation, not browsing unrelated website sections.

### Visual ingredients from the supplied card

- Deep ruby/crimson panels and corner blocks.
- Warm cream/peach parchment with very faint geometric tessellation.
- Double gold border and cusped/scalloped frame.
- Central ornate cartouche around the couple's Arabic calligraphy.
- Ruby gemstones and rose-gold leaf sprays.
- Gold flourish dividers.
- Large serif date typography and italic programme headings.
- Deep red bold sans-serif details.

Use the designer's original artwork wherever possible. Do not replace the couple's calligraphy with a font approximation or generated Arabic lettering.

## 2. Colour system

These are **working design tokens**, not a claim that every hex value was sampled exactly from the PDF. Sample the real card artwork and adjust after the first visual prototype.

```css
:root {
  --ruby-950: #390711;
  --ruby-900: #520B1A;
  --ruby-800: #741629;
  --ruby-700: #901B32;
  --ruby-600: #A9273D;

  --gold-800: #76500F;
  --gold-700: #916A1D;
  --gold-600: #AD8130;
  --gold-500: #C09A4A;
  --gold-300: #D9BB7D;
  --gold-100: #F2E3BF;

  --parchment-100: #FCF3E8;
  --parchment-200: #F5E6D4;
  --parchment-300: #EBD4BD;
  --rose-gold: #C98F7B;
  --ink: #35151A;
  --muted-ink: #715D58;

  --foil: linear-gradient(
    110deg,
    #916A1D 0%,
    #D9BB7D 34%,
    #FFF0C9 50%,
    #C09A4A 68%,
    #76500F 100%
  );

  --ease-lux: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-soft: cubic-bezier(0.65, 0, 0.35, 1);
}
```

### Contrast rules

- Body text on parchment: `--ink` or `--ruby-800`.
- Small labels on parchment: dark ruby/ink, never pale gold.
- Gold is for borders, ornaments, decorative strokes and large display accents.
- Text on ruby: parchment/cream.
- Validate final colour pairs with a WCAG contrast checker; do not rely on approximate contrast comments.

## 3. Typography

| Role | Font | Treatment |
|---|---|---|
| Date/display caps | Cinzel | Medium/semibold, wide tracking |
| Programme/headings | Cormorant Garamond | Italic, graceful, 32–56 px |
| Body/form | Inter | Clear, 16–18 px |
| Arabic | Amiri | Only for approved Arabic text |
| Urdu | Noto Nastaliq Urdu | Only if approved Urdu is rendered as live text; otherwise use original image crop |

- Keep body text readable and avoid thin weights on mobile.
- The groom's message should retain comfortable line spacing and exact punctuation.
- Use actual original-script artwork for the name calligraphy wherever possible.

## 4. Signature components

| Component | Design |
|---|---|
| Ogee/cartouche frame | Custom SVG with double gold stroke and soft inner cream surface |
| FM wax seal | Ruby seal, subtle embossed FM, small highlight; no photorealistic fake wax |
| Envelope | Folded cream card inside ruby envelope; gold edge and corner ornament |
| Gem countdown tile | Ruby tile, thin gold border, large cream numeral and small dark/ruby-safe label |
| Gold flourish | One reusable SVG divider; draw-on animation is subtle |
| Primary CTA | Ruby fill, gold outline, cream text; clear hover/focus/pressed states |
| Secondary CTA | Cream surface, gold border, dark ruby text |
| Event card | Cream parchment, gold left rule/mini cartouche, printed event name/date/time |
| RSVP progress | Three small ruby/gold gems; completed step has a clear text label too |
| Wish card | Cream card with first name, optional city, approved wish; no public surname/phone |

## 5. Page storyboard

### 5.0 Envelope intro — the first emotional beat

**Composition**
- Full viewport deep ruby backdrop with a faint low-contrast geometric pattern.
- Centered cream envelope, ornate gold flap, FM wax seal.
- Gold/cream caption: **“Dawat Namo Moklo Che”**.
- Helper: “Tap to open”.
- Visible **Skip** control.

**Motion**
1. Seal gives a small glint.
2. On tap, seal opens/cracks subtly.
3. Envelope flap lifts.
4. Invitation card rises and settles into the hero.
5. Transition completes in about 1.8–2.4 seconds.

Rules:
- No forced wait; user can skip immediately.
- Skip after a short delay is fine but must remain discoverable.
- Once opened, do not replay on every scroll/navigation event; remember for the current session.
- Reduced-motion visitors go straight to the hero.
- No audio.

### 5.1 Hero — recreate the cover page

- The hero should resemble the cover art: parchment center, ruby corners, gold double border, ornate central cartouche.
- Couple calligraphy / artwork above the date when supplied.
- Date lockup:

```text
JANUARY
THURSDAY   14   AT 12:30 PM
2027
```

- Below, a restrained title: **Mulla Mohammed weds Fatema**.
- Large countdown to Thursday 14 January 2027, 12:30 PM IST.
- Primary actions: **View Programme**, **RSVP**, **Venue**.
- Keep enough first-screen content visible that guests understand this is a wedding invitation even if they skip the animation.

### 5.2 Invitation panel

- Use the actual card's original-script image/crop for the Bismillah, Urdu couplet and Lisan al-Dawat paragraph unless verified Unicode text is supplied.
- Frame it with parchment, a ruby side panel and gold flourishes.
- Add an English gist only after family approval.
- The content must remain readable on 360 px screens; do not shrink a full-page image until it is illegible.

### 5.3 Groom's personal message

- A message-card treatment inspired by a WhatsApp note, but more elegant than a literal chat screenshot.
- Small sender label: “Mohammed”.
- Render the exact message from PRD §4.4.
- Reveal line-by-line only in full-motion mode; no fake typing delay that blocks reading.
- The final playful line can receive a single subtle gem glint; no violent shake or bouncing text.

### 5.4 Couple and families

- Two gold-framed name plates.
- Groom then bride, with a refined “ni shaadi ma'a” ornament between them if the family confirms that exact wording.
- Parentage below in readable body type.
- Use original calligraphy images if supplied. Do not draw Arabic calligraphy with regular web fonts.
- Family spelling remains hidden from public release until confirmed.

### 5.5 Programme — an elegant timeline

Show the three entries in chronological order.

Each card contains:
- Event name exactly as approved.
- Gregorian date and weekday.
- Hijri label exactly as supplied.
- Start time.
- Venue only when confirmed for that function.
- A clear status chip (Upcoming / Started / Past) without inventing completion times.
- **Add to calendar** action.

Desktop may use an elegant timeline with decorative pinned geometry, but do not force scroll-jacking. Mobile uses a vertical timeline; all event details are visible without horizontal carousels.

The Thursday card can be visually prominent. Do not add a second separate Nikah card unless the family confirms a separate time.

### 5.6 Venue — useful, not decorative only

- Venue title: **Mazaar e Najmi, Ujjain**.
- Use a verified map pin/address before embedding a map.
- Before the pin is confirmed, show a clear Google Maps search link only; do not embed a guessed location.
- Buttons: **Open in Maps** and **Share location**.
- Optional travel/parking/stay blocks remain hidden until verified details are supplied.
- Map iframe is lazy-loaded; the plain venue text remains available if embedding fails.

### 5.7 RSVP — simple and trustworthy

- Parchment panel on a ruby background.
- Three steps with 3 small gems and text (“Who”, “Functions”, “Wish”).
- Inputs remain large, 16 px minimum, with clear labels.
- Event choices are large selectable cards.
- Show maximum household size beside guest count if the invitation is personalised.
- Submit button: **Send my reply**.
- Success: restrained wax-seal stamp, concise confirmation and selected-event summary.
- Network failure: explain that the reply has not yet been confirmed. Offer retry and WhatsApp fallback.
- Do not show a false success animation before the server confirms.

### 5.8 Optional live counters and wishes

- Default hidden until family approval.
- If enabled, show aggregate counts only: families confirmed, guests attending, attendance by function.
- Label as periodically refreshed, not instant real-time.
- Wishes appear in a calm static grid or gentle fade-in. Avoid fast auto-scrolling marquees.
- Host moderation is required before publication.
- Empty state: “Be the first to send your wishes” (only if wall is enabled).

### 5.9 Footer

- Approved family sign-off.
- FM monogram.
- “Share this invitation” action.
- Small optional maker credit; keep it discreet.

## 6. Navigation and sticky controls

- Top: small FM monogram, navigation to Programme / Venue / RSVP.
- Mobile: one floating RSVP pill or gem button after hero; hide when RSVP is in view.
- Never cover form controls, browser bottom bars or safe-area space.
- Give the guest a “Back to top” affordance near the footer.

## 7. Motion language

| Element | Motion | Constraint |
|---|---|---|
| Envelope | Seal → flap → card rise | One-time, skip, ≤ 2.4 s |
| Section reveal | Opacity + 16–24 px translate | 500–800 ms, once |
| Cartouche | Clip-path or scale reveal | One-time, fallback without clip-path |
| Gold shimmer | One sweep on selected decorative line/text | Never continuous |
| Flourish | SVG stroke draw | Small number of paths; static fallback |
| Gem glint | Tiny opacity/translate flash | On meaningful interaction only |
| Timeline | Line draw as it enters view | No scroll-jacking |
| Countdown | Gentle digit change | No flashing every second |
| Success | Seal stamp + limited confetti | ≤ 1.2 s; easy to disable |

Do not animate every leaf, gem, line and text block. Restraint reads as luxury.

### Quality tiers

- **Full:** envelope animation, selected reveals, one-time shimmer, small particles.
- **Lite:** CSS opacity/transform reveals, no particles or parallax.
- **Static:** no intro, no movement; all content visible.

Reduced-motion always gets Static or the least motion possible.

## 8. Responsive design

| Width | Layout |
|---|---|
| 320–360 px | Single column; countdown 2 × 2 if needed; no side-by-side form fields |
| 361–480 px | Single-column invitation card with 16–20 px gutters |
| 481–1023 px | Centered card 520–680 px; ruby ornaments as side framing |
| ≥ 1024 px | Main column max 1100 px; programme may use two-column layout; no forced pinned scroll scene |

Use safe-area insets and `100dvh` with `100vh` fallback.

## 9. Microcopy

| Location | Copy |
|---|---|
| Envelope | Dawat Namo Moklo Che |
| Envelope hint | Tap to open |
| Hero title | Mulla Mohammed weds Fatema |
| Programme title | Programme · Inshallah |
| Main CTA | View Programme |
| RSVP CTA | Aapne Awanuj Che — RSVP karo |
| RSVP heading | Will you join us? |
| Yes | Yes, Inshallah |
| Maybe | Maybe |
| No | Can't make it |
| No helper | We'll miss you. Your duas mean a lot. |
| Submit | Send my reply |
| Success | Shukran! Your reply has been received. |
| Closed | RSVPs are currently closed. Please contact the family. |
| Offline | We couldn't confirm your reply. Please retry or use WhatsApp. |
| After event | Alhamdulillah — thank you for your duas. |

Use the original playful wording in the groom's message. Do not overuse that line in the form; an RSVP “No” option must remain comfortable and guilt-free.

## 10. Accessibility and finish

- Contrast checked, not assumed.
- 48 px touch targets.
- Focus ring visible against both parchment and ruby.
- Keyboard access to envelope (Enter/Space) and Skip.
- All buttons have accessible names.
- Decorative SVGs `aria-hidden="true"`.
- Images have useful alt text; purely decorative flourishes use empty alt/hidden semantics.
- Countdown screen-reader equivalent is static.
- No auto-playing sound, no flashing, no forced scroll or hover-only content.
- Page still communicates the invitation when JavaScript or animation fails.

## 11. Visual review checklist

- Does the first screen look like *this invitation*, not a generic wedding theme?
- Is the couple's calligraphy crisp and not retyped?
- Does ruby look rich rather than neon?
- Is gold used as detail, not unreadable body text?
- Is the cream texture subtle enough that body text remains clear?
- Can an elder find date, time, venue and RSVP immediately?
- Does the mobile page still feel premium without parallax or particles?
- Does the interaction feel deliberate rather than gimmicky?
