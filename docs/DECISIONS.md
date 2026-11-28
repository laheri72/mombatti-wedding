# Decision Log — Mohammed WEDS Fatema

Use this file to record the final answer from the groom/family. Update it before changing `src/data/wedding.ts`.

| ID | Topic | Current working assumption | Final decision | Approved by | Date |
|---|---|---|---|---|---|
| D1 | Groom's father/family spelling | Friend's correction says “Mufaddal Bhai Mumbaiwala”; original card extraction appears different | OPEN | | |
| D2 | Thursday 12:30 PM slot | One Thursday programme entry: “Darees & Walima”; Nikah is associated with the wedding invitation | OPEN | | |
| D3 | Venue for all functions | Mazaar e Najmi, Ujjain is printed as the programme venue | OPEN | | |
| D4 | Exact Maps pin / entrance | Not supplied | OPEN | | |
| D5 | Event end-times | Not supplied | Leave unset; do not invent | | |
| D6 | Invite model | Prefer one random token per household | OPEN | | |
| D7 | Household attendance | Selected functions apply to the whole party unless family says otherwise | OPEN | | |
| D8 | RSVP deadline | Not supplied | Host controls in Config sheet | | |
| D9 | Public counters | Disabled by default | OPEN | | |
| D10 | Wishes wall | Disabled by default; host approval required | OPEN | | |
| D11 | Public help number | Not supplied | Hide contact block | | |
| D12 | Religious text assets | Use designer image crops or verified Unicode source | OPEN | | |
| D13 | Stay / parking / travel info | Not supplied | Omit | | |
| D14 | Post-event retention | Working default: export and delete/archive within 30 days | OPEN | | |

## Change protocol

1. Record the family's answer here.
2. Update `01-PRD.md` if the answer changes product behaviour or approved content.
3. Update `src/data/wedding.ts` as the single frontend source of truth.
4. Update relevant API/Sheet validation if it changes event permissions or RSVP rules.
5. Add a line to `CHANGELOG.md`.
6. Do not silently overwrite earlier decisions; note what changed and why.
