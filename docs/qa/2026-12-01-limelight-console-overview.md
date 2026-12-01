# Limelight console overview · December 1, 2026

Scope: the first console overview on the Limelight landing page. This is a bounded repair, not whole-template acceptance.

Reference: https://limelight-landing.reui.io/ (public preview, read-only). Desktop 1440×1000 and phone 390×844 were captured with genuine Chromium. The Browser plugin is not available; the existing Playwright runtime and managed Chromium trust were used without certificate bypass. A sandboxed browser first returned ERR_CERT_AUTHORITY_INVALID; the same script with managed system trust succeeded. Official requests were limited to GET/HEAD.

The public phone overview keeps its title and period indicator on one row, hides the long description, and exposes the first two metric values in the first viewport. Both original local foundations instead stacked the native period selector below the visible description. Their metric grid began at y=840.83, below the public grid's first label near y=777. The public desktop title/period row was also compared.

The implementation now uses the actual free ReUI c-frame-1 composition: Frame, FrameHeader, FrameTitle, FrameDescription, FramePanel and FrameFooter. The free example was read before editing: https://reui.io/r/radix-nova/c-frame-1.json. This replaces the overview's handwritten panel/header/footer composition. Existing native ReUI ToggleGroup and chart renderers remain in use. Template-only CSS supplies the observed dark console colors and responsive density; the local four metrics and independent period values remain intact. No shared component was edited and no official media was imported.

Baseline: frozen production origin http://127.0.0.1:38711, separate real Radix and Base entries. All four new foundation×viewport cases failed with original traces retained at /tmp/limelight-d1/test-baseline. In the phone both selectors began at x=75 beneath the title ending at x=215.80. In the desktop both selectors began 6.75px below the title. Baseline screenshots were viewed individually for all four combinations. The public desktop and phone captures were also viewed.

Candidate: frozen dual production origin http://127.0.0.1:35497, snapshot /dev/shm/bricklane-followup-main-r11/source. All four new foundation×viewport cases passed on the first candidate run. All four candidate screenshots were actually viewed alongside the public captures. At 390px the metric grid now starts at y=786.33 on each foundation, 54.5px earlier than the baseline; both first metric values are completely inside the initial viewport. The native title/period row remains on one line. All four local metrics remain present, including the two lower phone metrics. The public preview uses an animated period illustration; local period interactions and independent values remain intentional local behavior.

Source drawer, Copy, and single-file downloads passed for marketing.tsx, marketing.css and the actual reui/frame.tsx in each foundation. Default source opens the real marketing implementation. All six selections matched frozen candidate bytes, clipboard text and downloaded single-file text. Both source screenshots were viewed. The source-target mapping still points to the same marketing module; its existing import collector includes Frame transitively. There are no new module paths or route changes requiring source-target metadata changes.

All 22 unchanged native regression cases passed in 2.7 minutes with one worker and zero retries. These cover period/billing required selection and values, all four tour panels and native keyboard navigation, mobile menu state, theme toggles, host-route preservation, and Trial Escape/return focus. Nova runs at both widths on both foundations; all seven other styles run on phone for each foundation. Together with the four new cases, this scope passed 26 browser cases. Alternative-style results establish those interactions, not whole-template visual equality. Root owns the actual ZIP and independent-project verification, exact-SHA CI, commit, push and deployment confirmation. Those outcomes are not claimed by this receipt.

| Browser check                          | Result                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| Page identity and true primitive entry | Pass on Radix / and Base /base/                                                 |
| Meaningful first-screen content        | Pass at 1440×1000 and 390×844                                                   |
| Framework error overlay                | None in the reviewed captures                                                   |
| Console/page errors                    | None in the four local captures and source checks                               |
| Native interaction proof               | Pointer Month, keyboard ArrowRight/Space to Year; all four metric values update |
| Genuine screenshot comparison          | Four local candidates, four local baselines, public desktop/phone               |

Formatting, oxlint and git diff --check passed for the three scoped source/test files. Template-specific CSS remains necessary because the landing console has a fixed dark visual treatment and compact responsive illustration; shared free component defaults are preserved outside this consumer.

Candidate source SHA-256:

- marketing.tsx: c5db54b67fc6cf16373a665b3a351dd8b836a4ede2b8ce89e02125b9d24488a4
- marketing.css: 7144612a034fcac301804929acea1a7e3b8105d6ac838ab9f7822be8822e7aca
- limelight-native-controls.spec.ts: d2c2c8f01a2f35712f9c1e6820efa7a834d225a938697c78e99a95420fe40195

Rendered HTML entry SHA-256:

- Radix /: 1adfc5cf41a6972477d3d813f3e41e62c29f869be6267738fa5b18634b4fb9c3
- Base /base/: 4ce77f5cec44fa057e590572f4e9dc075c5ae8cb2647bc88744dd14aa183308a

Remaining scope: whole-template geometry, other console surfaces, public service behavior, all-style visual identity and exact screenshot equality are not claimed. The existing original brand mark, independent avatars, all four local metrics and lower console panels were retained.

Evidence outside Git: /tmp/limelight-d1/official-{1440,390}.png, official-console.json, baseline-{radix,base}-{1440,390}.png, baseline.json, candidate-{radix,base}-{1440,390}.png, candidate.json, source-checks.json, pins.json, test-baseline/, test-candidate/ and test-existing/. Official screenshots are private evidence and are not distributed with the project.
