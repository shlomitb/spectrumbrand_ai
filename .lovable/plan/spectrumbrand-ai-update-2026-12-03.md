# SpectrumBrand.AI update

## Flow and content
- Expand the existing one-question wizard to six steps: name, grammatical form, strengths, optional real-life example with Skip, target role, and an off-by-default spectrum toggle.
- Keep the current visual design and Hebrew-first RTL behavior. Update the third hero card to “Post & get noticed” / “מפרסמים ובולטים” and add the no-storage privacy line.
- Keep Ben and add Noa, label both as fictional, and store polished Hebrew and English fallback posts for each.

## Generation and results
- Extend the existing server function so the LLM receives every profile field and writes only in the selected UI language. Enforce factual grounding, concrete detail, distinct LinkedIn/Facebook styles, word limits, one clear call to action, Hebrew grammar and the spectrum-choice rule.
- Keep the running AI request alive while showing a fictional demo’s pre-written fallback after six seconds or on failure; custom profiles keep the friendly retry state.
- Add a “What we used” strip with editable/removable fact chips and Regenerate. Make both posts editable textareas, retain copy confirmations and analytics without content, and add the public-post safety note.

## Accessibility and verification
- Preserve reduced-motion support and RTL transitions; raise small controls to at least 44×44px and retain keyboard/focus behavior.
- Add focused tests for step validation, grammatical form, spectrum defaults, demo content and post limits, fact-chip editing/removal, and privacy-safe behavior.
- Run the tests and exercise Ben, Noa and a custom Hebrew/English journey in the preview, including chip edits, regeneration, post editing and copying.

## Technical notes
- Reuse the existing TanStack server function and Lovable AI Gateway integration; no browser keys, database storage or new analytics payloads containing profile/post text.
- Keep transient profile, generated posts and edits in React state only.
