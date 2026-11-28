# Wedding asset pack: Mohammed weds Fatema

Everything here comes from the designer's own PDF (Mohammed_WEDS_Fatema.pdf). Nothing was redrawn or retyped.
Religious text and honorific lines are the original artwork. **Do not retype or edit them.**

## How it was made
- The PDF is a Word export, so most artwork is stored as separate images **with real transparency masks**. These were extracted losslessly (web/calligraphy, web/ornaments).
- The invitation text (Bismillah, couplet, Lisan al-Dawat paragraph, parentage, request line, sign-off) was rendered from the PDF's embedded fonts at 4x, matted to transparency, and the calligraphy images were composited back into place (web/invitation-text; 4x PNGs in source/).
- The jeweled cartouche and corner sprays were cut from the flattened page art with a colour-distance matte (web/cutouts). **They are designed for parchment (cream) backgrounds.** On ruby panels you may see a faint light edge.
- web/backgrounds are the three full-page card artworks exactly as embedded (976x1411, about 127 ppi).

## Folder guide
| Folder | What | Use |
|---|---|---|
| web/backgrounds | 3 full-page card arts | Scene backgrounds (cover, invitation, programme). Use background-size: cover |
| web/cutouts | cartouche + 4 sprays (alpha) | Hero centerpiece; parallax corner layers anchored to viewport corners |
| web/calligraphy | names, shaadi, Bismillah, FM, honorific lines | Names scene, envelope seal, hero |
| web/ornaments | gold flourish, scalloped frame | Dividers, frames |
| web/invitation-text | 5 transparent text blocks | Invitation scene: reveal block by block with a gold mask wipe |
| source/ | PNG masters (text at 4x) | Re-export or enlarge |
| manifest.json | sizes and intended use per file | For the agent |

## Quick usage
- Parallax sprays: position:absolute at the matching corner, width about 38-45vw on mobile, animate translateY/rotate by +/-6-10px on scroll.
- Text blocks: wrap each in a div with mask-image linear-gradient and animate mask-position for a left-to-right gold wipe. Keep dir="rtl" irrelevant: these are images, so give each an alt text such as "Invitation text (original script)".
- Add width/height attributes from manifest.json to avoid layout shift. Lazy-load everything below the hero.

## Known limits
1. Backgrounds are low-resolution (976x1411). Fine on phones; may look soft on large desktop screens. Ask the designer for the original/high-res files if available.
2. The page art is flattened, so ruby panels and the parchment pattern cannot be separated into layers. A tileable pattern needs the designer's source.
3. The Du'at honorific lines inside the paragraph are verified by eye against the PDF only. Have a family member proofread the final site.
