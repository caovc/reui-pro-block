# Visual replication verification backlog · 2026-11-12

This is a representative audit of previously delivered surfaces, not a claim
that the complete block or template catalog has been visually verified. Findings
require newly captured, inspected reference and local screenshots. Original
Bricklane branding, licensed replacement artwork, disclosed local fixture data,
and unavailable backend services are intentional boundaries.

## Six local sales workspaces

The risk board, deal sheet, CSV importer, pipeline, forecasting view and follow-up desk reuse the free ReUI DataGrid, Kanban, EventCalendar, Gantt, Timeline and Stepper. Edits and history stay local. The first run passed 58 of 66 checks. Status messages moved inline to avoid covering the next action. The narrow month grid now reserves space for timed and all-day entries, and the pipeline uses stable column IDs for CSS widths. All 66 browser checks passed on the corrected build. Both desktop and phone views were compared with public renders. The preceding inventory, room and invoice screens passed all 50 checks, including immediate Escape with focus restored to the owner.

## Orders, shipping, room planning and invoicing

The product editor, shipping label, order details, room planner and invoice workspace use the shared ReUI table, Gantt, number field, stepper and timeline. The registration form adapts the free ReUI signature pad with its MIT notice. Changes stay in local demo data. Phone checks caught two negative margins on the dense frames and the customer clear button. The fixes stay local to those panels and preserve the zero-overflow checks. The guest profile switch also has explicit accessible labels on both options. On the second run, one of fifty checks caught an early Escape closing the order behind its customer dialog. The detail now claims the key as soon as it mounts. Tests also check return focus for shipping, customer and terms. On both public desktop foundations the three inventory overlays render about 384 pixels wide with clipped or overlapping columns. Their local versions deliberately keep a wider two-column desktop layout and a single column on phones. All five preceding assistants passed 72 browser checks across both foundations. The 68 earlier statistics ZIPs passed 102 independent runtime checks.

## Five local assistant workspaces

Voice, structured replies, receipt review, document Q&A and a popup use the shared ReUI message, attachment, code and sidebar components. The demo keeps transcripts, approvals and voice state local. The first phone checks caught clipped approval controls and a long header that pushed history off screen. The dialog now restores its opener and exposes one undo action. The preceding eight business views and the shared stock ledger passed all 84 native checks across both foundations.

## Sales, inventory, travel and operations summaries

Eight dedicated views share ReUI calendar, progress, filtering and grid controls. Both inventory overviews use original product photos with local image attribution. A phone failure trace showed the deposit notification blocking the fulfillment button. The order sheet now announces local payment and fulfillment feedback above its controls. Evaluation coverage checks that applying a date window returns focus before the next keyboard action. The previous media and menu corrections passed all 34 targeted browser checks, including four real ZIP allowlists.

## Inventory media and consecutive menu actions

The general data entry imported the stock ledger transitively. That put its product sheet into four unrelated source ZIP checks. Registered business views now load separately. The source graph checks both absence in the data examples and presence of the licensed media and attribution in the ledger. Outgoing Base UI menus become inert during their exit animation. The shared row action menu respects focus already handed to another control or dialog. The earlier failed runs and the original archive allowlists are retained.

## Seven product filter sidebars

Compared all seven public and local initial states at 1440 and 390 pixels. The dedicated card, sheet, tray and accordion views use ReUI Frame and Rating, shared fields and separately labelled price thumbs. The small local assortment drives the option counts, stock chip and applied product list. These counts differ from the public catalog. Filter choices, reset and apply are local to each preview. Inventory regression evidence is retained for the initial 12 failures in the preceding batch and the passing 36-case rerun after correcting variant matching, narrow controls and keyboard focus.

## Inventory, usage, members and contact records

Ten solution previews now open their own implementation files. Stock pages share a local purchase order model and use the free ReUI grid, frame and icon tiles. The photos come from an original local contact sheet. Each health record has its own four-digit SKU suffix so entering a full code in the planner selects one product. Partial searches still match related variants. Tests check individual crop positions and the placement of Export in the reorder header. The remaining views cover prompt inspection, AI spend, invoices, metering, member access and customer activity. Changes stay in the local fixture. Compare each route on both foundations, including the phone layouts and the keyboard return path from sheets. Downloaded projects are checked separately.

## Dedicated marketing pages and nested dialog checks

All 47 blog, comparison, walkthrough, call to action and hero entries have dedicated previews and source targets. They reuse the free ReUI tabs, dialogs, carousels, form fields and cards. Custom artwork, editor interactions and requests stay local. Desktop and phone comparisons exposed displaced icons, missing masks in the production build and extra lines of text. The narrow design dialog now gives all three labels room. The blog check targets the exact Read Next region so the two recommendation links are counted separately from the outer Read Next Post navigation and byline. Both builds and 853 tooling checks passed for b77b255. The failed settings and profile flows were rechecked in focused groups. For f8fea66 the keyboard fix preserved selected people and specialties when Escape reached a closed picker. All 24 role and people cases and 30 calendar and rollout checks passed. Each design preview tab now stays inside the narrow list. A stationary pointer no longer resets a feature selection as its dialog closes. Commit c4be5c6 restored focus after row updates in the invitation and vendor wizards. Both builds, 853 tooling checks, 12 keyboard flows and four related source checks passed.

## Dedicated settings and profile previews

Fifteen settings and six profile entries select their own controls and source files. These pages reuse the free ReUI tabs, sheets, form controls and switches along with Drive team and billing controls and the Lucent origins dialog. Account changes, imports and keys stay local. Both production builds, 821 tooling checks and 102 interactions passed for metrics commit 8a025b0. Visual review covered all 17 initial views at both widths. The sales heading uses two lines on mobile in both views. The second activity item wrapped locally, so its sample text was shortened. For dashboard commit c808134 the 32 downloads contained 7728 verified files. All 32 independent builds and 60 standalone browser cases passed.

## Dedicated metric views and source previews

The catalog lists 17 stats pages, numbered 1 through 15 plus 17 and 18. Their independent registry selects the rendered metric implementation for the source panel. Tiles, stacked trends, segmented progress and menus reuse the free ReUI Frame, Card, NumberField, Chart, Progress and Dropdown Menu examples. Calculations and edits use local records. The preceding schedule commit e55f2d0 passed both builds, 806 tooling checks, 24 interaction cases and 92 related regressions. The 24 cases also passed after the spacing adjustment. At 390 pixels, the creation and deadline documents measure 883 and 1084 pixels tall against 884 and 1083 in the reference.

## Schedule spacing at narrow and wide widths

All six creation cases passed with the corrected picker. At 390 pixels the initial form was 25 pixels taller than the reference. Local field spacing and header padding are tightened, and the deadline shortcuts use the compact spacing and a distinct color for next week. Shared field styles remain unchanged.

## Member selector outside an agenda dialog

The first run passed 18 of the 24 new cases. In all six event creation cases the input expanded but its list remained unmounted. Base UI waits when its portal is given an explicit null container. Standalone forms now use the default portal while dialog pickers keep their existing dialog container. Tests check the filtered option count, the exact member and list dismissal, alongside the existing agenda flows.

## Schedule attendance, event creation, webinar and deadline

Schedule 5, 6, 7 and 10 have separate source targets. The new views reuse ReUI CalendarSelect, day buttons, Frame, Alert, Field and Badge with the existing agenda styles. Attendance totals stay independent of the current filter. Selecting a file, responding to a webinar and confirming a deadline affect the local example only. New coverage targets both foundations at 320, 390 and 1440 pixels. The preceding editor batch passed both production builds and 801 tooling checks. The initial 65 of 72 browser cases were followed by 12 passing authentication and deployment cases and six passing verification cases after fixes. Archive checks run separately.

## Verification editor focus

The first 72-case form run passed 65 checks. The remaining three Radix failures occurred after the management editor opened with a hint button ahead of the first text field. The trace shows the tooltip closing on Escape while the editor stays open. Focus the first editable field on open, or the additional owner for that specific action. Retain the original single Escape and trigger focus checks. Review the initial 12 pairs at 1440 and 390 px, including the compact controls and local artwork.

## Form label associations

On Radix, a multiword tab value generated an invalid space-separated ID and the deployment selector read the description twice. Preserve the display labels, use safe tab IDs and link each option to separate name and description elements. Verify both directions of the tab association and the accessible description without weakening the original name checks. List runtime checks also passed for all 44 standalone projects.

## Twelve application forms

Replace the shared business form with separate profile, checkout, invoice, authentication, member, verification, ticket, API key, role, customer, deployment and product editors. Each source panel opens its mounted implementation. Both starter variants load the form registry and preserve theme styles, required models, helper components and license files. Reuse free ReUI Frame, Tree, Scrollspy, Calendar Select, Time Picker, Color Picker, Timeline and Code Block alongside the existing upload and invoice controls. Keep changes local to the preview.

The preceding keyboard fixes passed the ten module cases and 32 timeline, sheet and deployment cases in isolation. List downloads from `c4a5379` passed 44 native captures and 44 independent builds. All 5258 original files matched after building.

## Duplicate action focus handoff

The first stricter check passed 12 of 14 scenarios. At 390 and 1440 px the Radix menu still held keyboard focus when the duplicate appeared. Create the row in the close autofocus callback so the menu releases its focus trap first. Keep the focus check on the copy and the original archive, cancel and undo interactions.

## Module insertion and finance records

Run `51979091606` reported five browser failures, including a detached Archive item after duplicating a module and missing focus on View Hold. Local event capture showed the old Base UI menu restoring focus after the copy was visible. Prevent that delayed return and focus the first inserted module by its ID. Finance activity now shares the deployed confirmation's early Escape handler, limited to its own dialog. Check the record's Done button, dismissal, the original trigger, and the still open timeline. The notification, deployment and Golf fixes shipped in `1cefad4` passed 45 local browser cases.

## Golf event edit and keyboard navigation

When a long name is saved, verify focus first returns to the renamed edit button. Move to the field link, open the event by keyboard, then return to Upcoming with browser Back.

## Nested deployment dialogs and narrow notification attachments

Test a keyboard rollback on sheet 15. The first Escape should restore focus to Roll back without changing rollout progress. A second Escape should return to the sheet opener. On sheet 7 check both the file preview and download button at 320px with a wide fallback font. The file name may wrap and both actions must fit their row.

## Application downloads and mobile dashboard controls

Compare the source picker and ZIP against the implementation in the selected foundation. The list, dashboard, planning, schedule, form flow, sheet and account examples now start in the same category component used by the preview. Their local files include the shared font and relevant form helpers. Verify the actual starter with both libraries and keep the complete family graph for categories without a separate entry. On dashboard 4 check that the voice filter count and label both fit at 320px after selecting two filters.

## Eight application dashboards

Follow the [dashboard collection](https://reui.io/blocks/application/dashboard/dashboard-1) in numerical order. Check fulfillment queues, module search and sharing, time entry changes, call reports, traffic ranges, service coverage, orders and royalty balances. Filtered exports use the current local records. Check the narrow table controls and the actual model selected in Code for each dashboard.

## Lists and board dimensions

The eleven [list examples](https://reui.io/blocks/application/list/list-1) now have six implementation modules. Check the fund range, holding validation and recalculated totals, persistent toggles when lists collapse, and company search with no results. The examples use local records.

Measure the Kanban scroll region at 1440px. Issue, workflow and progress boards use 1180px, sales, roadmap and renewals use 1240px, and support, release and access use 1280px. Recruiting has 1392px so the fifth lane is partly visible. Check the ticket actions below the heading on a phone.

## Admin and connection source panels

The [admin profile](https://reui.io/blocks/application/profile/profile-2) and [data connection](https://reui.io/blocks/application/sheet/sheet-22) previews keep their implementation files first. The member list, integrations, dataset view, connection form and other sections are separate modules. Compare the source view, clipboard, single file, and each file in the downloaded starter with the checkout. Keep the original source-loading and highlighting budgets.

## Calendar, boards and timelines

- The six [event calendars](https://reui.io/blocks/application/event-calendar/event-calendar-1) use the ReUI Event Calendar, event editing and local scheduling controls. Creating an event now uses the toolbar and an explicit start date.
- Each of the ten [boards](https://reui.io/blocks/application/kanban-board/kanban-board-1) has its own columns and card details. The free Kanban controls handle dragging, including keyboard moves. A local update retains hidden cards when a filter is active.
- The nine [timelines](https://reui.io/blocks/application/timeline/timeline-1) include inline, dropdown and sheet views. The previews use local project, activity and billing records. The source selector follows the active calendar, board or timeline.

The compact calendar test targets the toolbar action so the month grid's 42 day buttons remain usable. Weekly roster searches also check the Saturday assignment alongside the weekday exclusions. The daily view only contains the selected day.

## Source delivery

The code panel and ZIP generator share a source request for each block family. A fresh export still uses the selected theme and UI foundation. The inventory test compares the resulting file names and bytes with an unrestricted source tree for both foundations. In local cold-load samples for sheet-20, blog-1 and chart-1, compressed transfer fell by about 49%, 64% and 30%. The sheet took about 0.37 seconds longer to finish rendering on that sample. These timings cover the three measured pages.

The first interaction pass exposed delayed focus after filtering the boards, and overflowing attachments and scroll areas in the timelines. Verify the action on the restored row after Undo, and check that the tooltip closes before using Escape to dismiss the dropdown.

## Setup flows

- The seven [wizard examples](https://reui.io/blocks/application/wizard/wizard-1) cover billing, a vendor application, invoicing, a plan upgrade, invitations, product setup and a transfer. The invoice and upgrade share the calendar and selection controls adapted from free ReUI examples. Step validation, totals, line items and confirmation state follow each task.
- The nine [onboarding examples](https://reui.io/blocks/application/onboarding/onboarding-1) use a live preview, two sidebar layouts, a centered progress flow, a dialog, two agent setups, a carousel and a signup hero. The step controls use the free ReUI Stepper. The setup artwork and product previews are local replacements.
- Each of the 16 source selectors starts at the implementation displayed by the preview. The archive also includes its form router, model and controls. Agent setup, invitation, payment and transfer results stay inside the current preview. No command is executed and no credentials are sent.

- The 390 px Sera workspace step exposed a checkmark extending three pixels beyond the panel. The size choices reserve room for it, with a separate 320 px test for all eight selections on both foundations.

## Operational sheets

The previous panel required opening a duplicate card, then exposed the same save action on editors and read-only records. The public [Sheet collection](https://reui.io/blocks/application/sheet) opens the working surface directly. Bricklane keeps an inset on small screens and returns focus to the trigger on close.

- [Create Project](https://reui.io/blocks/application/sheet/sheet-1) and [Ticket Edit Sheet](https://reui.io/blocks/application/sheet/sheet-9) use project and issue controls from the workspace dialogs. Calendar and people menus stay within the sheet. Dismissing a menu leaves the editor open.
- [Help Center](https://reui.io/blocks/application/sheet/sheet-2) searches guides and keeps the result list when returning from a topic. [Keyboard Shortcuts](https://reui.io/blocks/application/sheet/sheet-3) separates simultaneous keys from multi-step sequences.
- [AI Model Chat](https://reui.io/blocks/application/sheet/sheet-4) and [Copilot Chat](https://reui.io/blocks/application/sheet/sheet-10) use local replies. [Comment Thread](https://reui.io/blocks/application/sheet/sheet-5) has replies, attachments and resolution filters. [Notifications Feed](https://reui.io/blocks/application/sheet/sheet-7) shares read state transitions and file handling with the existing feed.
- [View Customizer](https://reui.io/blocks/application/sheet/sheet-6) and [Relay Settings](https://reui.io/blocks/application/sheet/sheet-8) separate saved preferences from temporary edits. [Metric Detail Sheet](https://reui.io/blocks/application/sheet/sheet-11) exposes the target and dated changes as a read-only view.
- [Cron Job Detail](https://reui.io/blocks/application/sheet/sheet-12) and [New Cron Job](https://reui.io/blocks/application/sheet/sheet-13) share a schedule editor. A five-part string used to pass even with invalid minutes and hours. The preview now derives future runs from the expression and the selected time zone. Retry, skip, pause, and duplicate operate on local jobs.
- [Audit Event Detail](https://reui.io/blocks/application/sheet/sheet-14) separates details, changes, JSON and the request timeline. Resource history limits navigation to the same resource. Review state is local to the open inspector. A copied link identifies an event without carrying local review state.
- [Canary Rollout](https://reui.io/blocks/application/sheet/sheet-15) and [Failed Deploy](https://reui.io/blocks/application/sheet/sheet-16) open the running pipeline and failed log respectively. Promotion waits for the canary gate. Pausing stops the simulated clock. A retry starts another local attempt.
- [New Firewall Rule](https://reui.io/blocks/application/sheet/sheet-17), [Edit Firewall Rule](https://reui.io/blocks/application/sheet/sheet-18) and [Firewall Request](https://reui.io/blocks/application/sheet/sheet-19) share a local condition editor. Returning from a draft restores the request tab and keyboard focus. No rule is applied outside the demo.
- [SLO Error Budget](https://reui.io/blocks/application/sheet/sheet-20) and [New SLO](https://reui.io/blocks/application/sheet/sheet-21) use the local service records and their observation windows. Excluding an event updates the remaining budget and the burn chart.
- [Data Connection](https://reui.io/blocks/application/sheet/sheet-22), [New Connection](https://reui.io/blocks/application/sheet/sheet-23) and [Dataset Preview](https://reui.io/blocks/application/sheet/sheet-24) replace a connection test that accepted blank fields. Configuration changes invalidate the simulated result. Relinking a dataset starts with protected values masked.

## Account settings

The five public previews have distinct layouts. The previous shared settings form also submitted when some Radix actions were clicked. Each block now opens its own implementation in the source viewer.

- [Admin Permissions](https://reui.io/blocks/application/profile/profile-2) has six tabs. Saving or cancelling edits affects the current tab. The free ReUI Data Grid displays members, and permission checks are independent across roles. Saved values stay in the browser session.
- [Mailbox Accounts](https://reui.io/blocks/application/profile/profile-4) separates connected inboxes, reply routing and signature settings. Disconnecting an inbox then adding one could give two inboxes the same address. Each connection now gets an unused address.
- [Referral Rewards](https://reui.io/blocks/application/profile/profile-6) shows progress, qualification rules, reward tiers and recent activity. The copy controls offer a manual fallback. The CSV uses the visible activity records.
- [Meeting Capture](https://reui.io/blocks/application/profile/profile-7) provides meeting, consent, template and delivery preferences. [Role Capabilities](https://reui.io/blocks/application/settings/settings-5) groups ten switches inside a ReUI Frame and validates additional permission names. Changes are local demonstrations. No meeting is recorded, no mailbox is connected and no invitations are sent.

## Booking, customer records and fleet operations

- Schedule 4 uses the selected date to show the host, platform, duration and available appointment times. Past dates are disabled. Days without appointments have their own empty state. The free ReUI calendar and frame use Bricklane’s October 22 fixture. [Public Booking Page](https://reui.io/blocks/application/schedule/schedule-4)
- Each upcoming Golf event links to its own field, grouped tee times and event details. The field links to member records. Staggered starts follow the event interval and shotgun groups share the start time. A separate Edit button opens the existing form. [Public event](https://golf-robot-fleet.reui.io/events/ev-1119)
- Robot Fleet maintenance can add a part to a hub and select it in a work order. Receiving stock releases a waiting order. The stock table and reorder form use the same price in cents. Three parts at $2.25 have a value of $6.75. [Public maintenance](https://robot-fleet.reui.io/maintenance)
- Manifest’s Customers menu opens the directory and its groups. Group member exports follow the current local customer records. The directory exports its own rows in the selected sort order, including new customers and names containing commas or quotes. [Customers navigation audit](../templates-business-layout-review.md)
- The Code tab and source drawer open the implementing file for 13 technical sheets and five account panels. The source picker also retains the shared form shell. Clipboard, single-file and project downloads use the selected implementation.
- The public Booking Page shows different time zone labels in Shanghai and New York while keeping the local slot times. The replica follows this behavior. Reset returns the calendar to its initial month and focuses the first appointment date.
- Upcoming event titles wrap inside their column at narrow and wide widths. Shotgun starts disable the interval control. Browser Back closes the event editor without saving its draft.
- Maintenance uses the free ReUI Badge to distinguish empty stock from a positive quantity at or below the reorder threshold. Receiving more than the minimum clears the warning. The downloadable template declares the GeoJSON types imported by its map.
- On Manifest and Surge, opening an order from the filtered table changed its fulfillment immediately. The order dialog now shows the record first. After an explicit change, focus returns to the order or to search if the row has left the results. Order exports use the current search and sort order. Surge customer exports follow the same table behavior as Manifest.
- A closed Golf event previously offered an Add member action that always failed. A full event could still show Open in Details. The field, editor and list now share the same registration state, including the live-event exception.
- The public booking page shows the weekday and day above the slots. At 1440px the extra month in the replica wrapped the title. The shorter heading keeps the full date in the booking summary. The phone calendar uses 42px minimum day buttons while retaining all seven columns.
- On March 26, 2027, Jerusalem changes from GMT+2 to GMT+3 before the first available session. The timezone label now follows the selected local time or the first available slot. The 10:30 confirmation retains the local time and shows GMT+3.
- Switching a live Golf event to Shotgun left the last group at 11:52 AM on the leaderboard. All seven groups now start at 11:04 AM, including in the scorecard and elapsed time calculation. Switching back restores each group's staggered start.
- A robot and its spare part can be at different hubs. Work orders and the reorder dialog identify the selected part by its SKU and its own hub, including when another hub uses the same SKU.
- On a 390px phone, the maintenance confirmation covered Reorder part in both downloaded projects. It now appears at the top on phones so users can reorder or undo while it is visible.

## Miro clinic openings

- In the [public dashboard](https://miro-clinic.reui.io/dashboard), Show all expands five openings to eighteen in place. The original replica navigated to Appointments. Its chair summaries were static and each time button opened the same 8 AM booking. The header shortcut, chair summaries and individual slots now open the existing booking form with a 30-minute draft for the chosen chair and time.
- The local one-day schedule uses Bricklane’s demo clinicians and hours. Saved bookings remove occupied time from the sidebar and dashboard, and the chair board displays the saved record. The local fixtures do not contact a clinic or an external appointment service.
- At 390px the public sheet places Start and End side by side with a 12px gap. Stacking them in the replica put the lower part of Note behind the footer. The booking sheet now keeps the two controls on one row and lets the form scroll on short screens. Its Room and Note fields follow the saved appointment into the chair preview and stay out of the next draft.
- Staff previously labeled all new visits as 30 minutes. Its Kanban cards use the same start and end as the chair calendar. A booking from 8:45 to 9:30 in Op 4 displays “Op 4 · 45m”. The full note stays in the visit sheet.

## December 9 review

- Pulse board actions now create tickets in the selected lane. The free ReUI Kanban and ticket sheet keep the initiating button as the focus target. Tickets started at SLA Risk carry the matching At Risk state into the detail view. The global New ticket action still starts in New.
- Calendar Contacts Hub retains enabled calendars when switching panels or periods in the current preview. The calendar checkboxes and header dots use the same selection, with each calendar retaining its own color.
- After a mobile Category Margin drill, the existing ReUI Data Grid scrolls the current category path into view and focuses it. The old build stayed at a horizontal offset of 900px after drilling through a row action.
- Signal Accounts can add a company to the current workspace session. The form uses local owner and profile choices, checks domains, and connects new records to company search, handover and CSV export. [Public Accounts](https://signal-analytics.reui.io/accounts)
- Dragging an empty time range in Strata opens the existing event form with the native ReUI calendar's start and end values. The anonymous Calendar demo shows the same range-to-form behavior. [Public Calendar](https://strata-observability.reui.io/calendar)
- Switching package managers clears the installation command copy acknowledgment immediately. Real clipboard checks cover the drawer and inline Code tab on both foundations.
- Six workflows reproduced on the deployed `8bc25ff` build. All 22 focused regression cases passed on the dual-foundation production candidate.

## December 8 follow-up

- On the earlier Pulse build, the 28px mobile sidebar button covered the Knowledge Base breadcrumb icon at 320px, 390px and 540px in Sera on both libraries. The existing ReUI trigger now participates in normal header layout, as it already did from 541px.
- Calendar Contacts Hub's success toast intercepted the next Schedule New Event click at 320px and 390px on both libraries. The mobile Schedule notification now clears the action while keeping the event confirmation visible.
- Environment Shell's shared command palette omitted actual nested pages such as Security’s Audit Log. It now lists the 12 existing leaf destinations, keeps the active sidebar item and heading in sync and restores keyboard focus after a selection.
- At Sera 390px, System Monitor covered the final 5.8px of Production’s caption and its chevron. At 320px, a genuine click at the middle of the Environment trigger opened the Monitor on both libraries. The phone header now wraps its existing ReUI switchers and keeps the Monitor in its own row. The checks include the longer Personal Workspace and Development labels.
- The block code viewer listed all source files in a select menu. The existing ReUI source Combobox now filters full paths in the drawer and inline Code tab. The code viewer keeps the original selection while searching and the open picker handles Escape before the parent drawer.
- Signal reset company ownership on leaving Accounts. The mounted workspace now retains assignments and the company or owner query. CSV exports reflect the current matches. The records and assignment logic use local fixtures. [Public Accounts](https://signal-analytics.reui.io/accounts)
- In Strata, an event draft dated January 19, 2027 opened the date picker on December 2026. The native year selector also omitted 2027. The date fields now include the draft year and allow selecting the next year from the demo date, with the same UTC dates and week start as the main calendar.
- In Meeting Scheduler, Cancel restored June 30, 2026 while the calendar still displayed July. The calendar now returns to June 2026 with the restored selection. Keyboard day selection and focus in Session Booking were verified as controls on the original build.

## December 8 review

- The 79 public category pages list 687 current blocks whose addresses and short titles are present in Bricklane. The catalog retains the earlier Deploy Board entry. The 24 public template detail pages also have corresponding Bricklane entries. Signal and Margin now link to their verified public previews from the template toolbar. [Signal](https://signal-analytics.reui.io/) · [Margin](https://margin-finance.reui.io/)
- On the previous Pulse build, both foundations lost focus after closing a directly linked article and found zero results for `  REFUND  `. Pulse now returns focus to the article link or to the search input if the result is filtered out. The search status announces the count and exposes the empty state. All six focused cases and 17 existing article, search and export checks passed on the dual production build.
- Strata's week grid previously started on Monday while its own event date pickers started on Sunday. Both now read the local General setting for the mounted workspace. The setting applies to the regular and On-call calendars, and the stored event dates remain in UTC. Four preference cases, 24 existing Calendar and Settings checks, and both actual source archives passed.
- In Calendar Contacts Hub, the previous Command results omitted Contacts, and an event created in Schedule disappeared when returning from another panel. The four panel commands now open their own panels and restore focus to the search trigger. Three event entry points share the same session records, and Schedule places a new event under the selected date. Eight Hub cases and three neighboring Calendar Context checks passed.
- Inventory Admin's desktop command search omitted Stock Alerts, and the old Base phone preview had no visible search trigger. Existing ReUI navigation and Command now expose all section pages on both libraries. The phone Sheet closes on Escape or page selection and returns focus to the corresponding opener. Eight native tests passed. Both actual starter ZIPs passed source, dependency and license checks. An initial scratch oracle compared the Base ZIP's button bytes to Radix source. The unchanged archive passed with the matching Base source.
- The official Signal preview exposes North Star independently of the goals scorecard. Bricklane's `/north-star` now opens the existing editable metric graph. Local scorecard links preserve the preset, select the linked perspective and focus the metric. Fourteen dual-foundation cases passed, including recorded history navigation, working edits and exact raw, clipboard, single-file and project download bytes for the North Star implementation. [Public North Star](https://signal-analytics.reui.io/strategy/north-star)
- Golf Tee sheet previously kept offering the 3:28 PM group in the Add a player shortcut after it departed. Both libraries now suggest 3:44 PM and show five bookable places. The desktop Open places filter excludes the departed group. The public and local phone layouts hide the scope selector, so the corrected phone checks use the toolbar, count and dialog focus. All four focused checks and 12 existing booking and source checks passed across the two libraries.
- After the six workflow checks passed across both libraries and eight styles, a screenshot review found clipped Inventory rail labels and adjacent header captions. The phone rail uses the free ReUI icon buttons and the header gives its existing controls room to wrap. Pulse's Sera mobile header restores the named compact icon actions. The Golf Tee sheet and directory keep 8px between the search icon and the input text. All ten responsive regressions failed on the earlier build and passed on the repaired one, including pointer hit targets and keyboard focus.

## December 2 review

- The public two-column FAQ allows keyboard focus to move through all six questions. The previous replica had two independent accordions. Its review action rendered as a button while both public previews expose a link. Public Maia, Luma, Rhea and Mira also use different accordion borders and insets. Between 640px and 767px the original replica started the section 16px too high. The corrected layout preserves the 64px top inset and uses the matching preset’s frame and controls.
- In the Pulse article sheet the public preview places a book icon in the breadcrumb, icons inside both status badges, and the author and date beside a small avatar. The previous narrow-screen layout placed its 23px title at y=111. The revised 16px title begins at y=73, with badges at y=109 and the byline at y=142, matching the public refund guide. Article text and avatar artwork use local assets. At 390px the local category text sits about 7px farther right and the shared close icon sits 10px farther right and 6px lower than the reference.

## December 1 review

- Category Tabs FAQ overflowed at 390px in five presets on both foundations. The public Base preview moves focus with arrow keys and activates a category on confirmation, while Radix activates it on focus. The original Base replica switched topics on focus and omitted question-header keyboard navigation. The public support control is a link.
- Pulse Knowledge Base’s six categories contain 18 guide links on the public page. Bricklane originally rendered 18 buttons; opening an article did not update the address, copying a link could drop the current preset, and closing the Radix sheet lost the originating row’s focus. At 320px and in Sera at 390px, the second footer action extended beyond the sheet.

- An additional Pulse review found that a single-line Knowledge Base breadcrumb could extend under the close button at 320px or 390px. The article header now reserves room for the close button and wraps long category names.
- Pulse retains a searchable field on mobile, which places its category grid about 42px lower than the reference. The article header findings from this review are covered by the December 2 comparison.

- On Tempo’s public Tasks → Board route the heading reads “Task board” and the summary sits above the five lanes. The local page showed a fixed task count after creating a task. At 320px and 390px its New task control wrapped below a 33px toolbar, where the board covered part of the control. The public cards keep their short metadata on the same line when space permits.
- The hosted Tempo suite exposed a second-card wrap on all six combinations of library and viewport. Locally, DejaVu Sans reproduced the 18px excess height: the second card’s labels required 4.2px more space than the row allowed. A smaller minimum gap preserves the short row while long labels still wrap.
- A subsequent Linux run reached the next assertion and exposed clipping in the task owner’s name. The downloaded app reproduced this with DejaVu Sans Mono. Tempo now wraps owner names and keeps the date and completion indicator visible. All 24 names fit in both the bundled font and the wider fallback on both libraries at 320, 390 and 1440px. One card grows 4px to display Sophie Bennett in full.
- In the corrected Nova board the first two Backlog cards measure 158px and 140px, with an 8px gap. The first card starts at x=279 on desktop and x=29 on phone, matching the reference. The Nova New task button measures about 106px versus 102px on the public page; its full caption and both edge hit targets fit.

- Overture’s public waitlist exposes a keyboard skip link on the first Tab and sets email-specific autocomplete and mobile keyboard hints. Both Bricklane foundations initially focused the catalog link. On a 320px Sera phone, a valid 60-character email local part also placed the signup confirmation at x=−66.95, clipping the address. The comparison exercised invalid email on the public form and used local fixture signups to check confirmation.
- Schedule 9’s public booking preview allowed switching from 9:00 to 9:45 after confirming a 45-minute session. Both Bricklane foundations disabled every time button after confirmation. A separate keyboard audit found that choosing a different month or year updated the calendar but lost the native select trigger’s focus.

- Review 3's latest reviews started at y=670 on both 390px previews, compared with y=630 on the public reference. The corrected local section starts at y=632. The desktop screenshots were unchanged. Using the existing ReUI DialogTrigger for the shared composer also restores keyboard focus to the opener on Radix. Twelve native cases covered dismissal, reopening and saving on both foundations.
- On the Sera 390px meeting scheduler, the footer had 300px of space and the Schedule meeting button extended 38px past its right edge on both foundations. Allowing the existing ReUI footer to wrap keeps the full label and both pointer targets inside it. All 32 combinations of foundation, style and viewport passed the booking and keyboard checks.
- The Limelight landing page now shows its first two metric values at 390×844. The console reuses the free ReUI Frame with its native period selector aligned beside the title. See [the desktop and phone comparison](../qa/2026-12-01-limelight-console-overview.md).
- Brand Scorecard now shows the reference's four sections and 18 rows. The reference uses section summaries, metric selection and reversible brand ranking. Bricklane computes the values from its own sales ledger and monthly retail observations. Eight styles on both foundations at 390px and 1440px passed checks for text bounds, click targets, chart values and keyboard folding. Separate 320px Sera checks caught and verified a fix for labels extending into the first brand column. Hiding a brand or the Spread column keeps overall ranks aligned in the footer.
- A read-only Strata General comparison tested Reduce animations with the browser motion preference set to its default. The Date format popup had no observed transition in either switch state. The Display chevron retained its 150ms rotation after the switch was enabled. Reopening Display reset the switch. These two controls did not establish a reference-wide reduced-motion policy.

## Financial grid review

On the desktop Fourplex Pro Forma grid the public reference showed 27 body rows. The matching Bricklane build showed 21. Missing items include debt service, cash ROI and four returns details covering total return, net cash flow, equity and appreciation. Nine per-row calculation basis selectors and four Add line controls were also absent. A row-by-row review found that the last public body row is an empty spacer. The replacement has all 26 labelled rows in matching order and a separate Total ROI footer. Debt service, cash ROI, equity and appreciation derive from the same editable financial model. The public Pages hostname was unavailable from the review environment. The local comparison used a build whose application sources and dependency manifests were checked against deployed commit `ec07cb0`.

At 1440px, the Sera Invoice Manager clipped five of eight Next Step captions on each foundation. Hand to Collections needed 161px in the 117px text area. The button had its full accessible name, but hovering did not reveal the clipped text. The local Sera button now wraps the full caption. All eight desktop styles passed the text, click-target and return-focus checks on both foundations. At a 32px browser font size the phone view originally broke Hand to Collections into eight lines. The Sera table now expands with the browser font and the action stays inside its scroll viewport. Both phone screenshots show Hand to Collections on two lines with complete words. All 20 cases passed including glyph bounds, word wrapping and keyboard checks.

## Merchant dashboard

Merchant brought the local catalog to nine Dashboard templates and 22 templates overall. Merchant includes the public sign-in screen, Home, two Plan, two Assortment, two Buying, two Stores, Promo and five Settings pages. At that milestone, Robot Fleet and Golf Robot Fleet were the two remaining gaps in the Dashboard catalog.

- In Chromium the 16 Merchant routes rendered on both foundations at 390px and 1440px. All eight presets on both foundations at both widths exposed an actionable New PO button on Home. The default phone stock cards begin at x=18, y=66 and measure 175, 207, 207 and 207px high. Desktop cards begin at x=274, y=66 and all measure 207px high.
- The Sera phone sign-in footer and the Mix column labels now fit. Two libraries and two widths reproduced the clipped Sera Mix labels. All four original cases and four Nova controls passed after the consumer button sizing was corrected.
- Testing found a navigation crash and a phone order dialog that collapsed to 32px after focusing Notes. The layout effect now completes without returning the browser's scroll promise. The SKU dialog and the mobile toolbar button have independent styles. Budget overrun coverage draws only on the available reserve.
- The two downloaded projects built under strict TypeScript and served independently. In each starter, Home, the cycle-count dialog, the forecast confirmation and the local sign-in route worked. Both projects use Bricklane branding and original retail fixtures.

## Robot Fleet dashboard

The Robot Fleet workspace includes Dashboard, Robots, Missions, Live Map, Maintenance, Alerts and Settings. Pausing and resuming a mission updates the robot and dashboard counts. Returning a robot keeps its cancelled mission in history. Completing repairs restores the paused state of a robot with a suspended delivery, so the dispatcher can resume it.

The 390px Sera Robots page previously clipped Open alerts and Add robot inside the grid while the document itself still measured 390px. Both controls now fit inside the 318px-wide content area. Network access to the street basemap was unavailable during verification. The map switches to a labelled original schematic with 18 robot markers, service zones and a keyboard-accessible robot list. Actual downloads from both foundations built under strict TypeScript and served independently.

## Golf Robot Fleet dashboard

The public club preview and the local template have ten destinations. The workspace covers the dashboard, tee sheet, members, events, shop, requests, robots, course, alerts and settings. The desktop rail and phone header link to the same profile. The club ledger connects shop transactions, member accounts and the dashboard. In both downloaded starters, completing a member sale changed the dashboard count from 65 to 66 and the sale survived a reload on the Members page.

The mobile review found a clipped operations page that could not scroll past the header, a resolved alert whose timestamp reduced its text column to 115px, and dark shop dialogs that inherited dark text from the host page. The alert layout now puts the timestamp in the phone metadata row. The shop lesson cards now match the public 56px card height and 62px row spacing. Sales by hour, By category and Latest sales use a common scroll area. The chart and category bars are contained within their own sections and all 65 receipts can be reached using the outer scrollbar.

On the 1440×1000 shop dashboard the reference places Items low across the full highlights card and Beacon at the bottom of the first viewport. In the first candidate each local Items low tile occupied 176px of the 368px metric grid. Reaching Beacon originally required scrolling the sidebar. In the updated desktop layout the tile spans all 368px and Beacon sits at y=920–976 on both foundations. The low-stock list has its own scrollbar so all six records remain reachable. At 390px the initial sidebar layout change left the screenshots byte for byte identical. An additional check at 1024×600 and 1280×480 exposed a zero-height low-stock list. The desktop sidebar now keeps room for the list and scrolls when the window is short. On both foundations a keyboard user can Tab to the named list, press End to read the sixth item, then Tab to Beacon and press Enter to open it.

The default-style review compared 20 public screenshots with 40 local screenshots across both foundations. The Members directory originally offered column sorting for Index and House account, though selecting Ascending left all 60 rows in their previous order. The public reference uses passive column labels and four toolbar sort options. The local directory now follows that behavior. Both foundations preserved each measured column width, including the 213px member column on phones, and all four toolbar options reorder the complete directory.

The Members desktop heading originally wrapped its metadata onto a separate line. The title and complete metadata now share a row. On both foundations, roster rows at 390px and 1440px measure 56px with 4px gaps, matching the reference; each name and member number occupies two lines totalling 36px. The phone and desktop column measurements stayed unchanged. On the tee sheet the local rows originally measured 69px high and the hour summary omitted the golfer count. The current rows measure 64px with 4px gaps, matching the public default on both foundations at 390px and 1440px. Hour summaries now report both tee times and golfers for the filtered slots. The first desktop row starts 11px higher than the reference. Requests service cards now measure 166px on phones and desktops and display the docked service status. At 390px the Sera disclosure button previously stretched to 50px and covered the first letters of the destination. Both foundations now show a 24×28px button with space between its icon and the destination.

Robot status counts now reflect the current search results. The six-segment battery indicator retains the numeric charge exposed by the Progress component. On the Course map, active restrictions now use the four states in the legend. The legend wraps into two rows on a phone. Pressing Escape in a map-pin dialog returns focus to the originating pin.

## November 30 catalog review

- All 687 public blocks across 79 categories have matching local names. The local catalog also retains Deploy Board. This comparison covers catalog entries. Visual and interaction checks are recorded separately for each reviewed surface.
- At the time of the inventory, the public Dashboard category contained 11 templates and Bricklane contained eight. The three additions were [Merchant](https://reui.io/template/merchant-retail), [Robot Fleet](https://reui.io/template/robot-fleet) and [Golf Robot Fleet](https://reui.io/template/golf-robot-fleet). The other categories match in count with nine SaaS, two E-commerce and two Landing templates. These dashboards are tracked separately. The Merchant section above records subsequent progress.

- On both reference widths Manifest’s Inventory button reveals Stock ledger, Reorder queue and Purchase orders. Its Stock ledger filters by category, supplier, location and status and distinguishes on-hand, allocated and available units. The earlier local Inventory link opened a product table. The three inventory routes now use a shared stock ledger with 70 initial SKUs. On both foundations a dashboard restock moved the Merino Ribbed Beanie from 28 to 38 units in the detail and the dashboard row. Catalog edits and purchase-order receipts also update the dashboard and ledger. Across both foundations, eight styles, two widths and three routes, all 96 filter controls were reachable and restored keyboard focus after Escape. A separate Lucent Services issue affected the closed section indicator at both widths. The local menu now points right when collapsed and down when expanded. Tests measure the actual SVG path in each state. Seven navigation cases passed per foundation, including keyboard activation, focus restoration, the phone drawer and service details.

## November 28 review

- The Sera 320px Quick Entry invitation flow was the only failed case in Actions run `45554925051`. A closing assignee picker still made its parent consume Escape. Holding its native exit animation reproduced the issue on both foundations. The same check found the issue in Create Project's status picker. Each fix is scoped to the dialog consuming the picker.
- In Atlas's 390px Sera profile, Preferences extended to 402px. At 320px and 390px, both foundations let the document scroll horizontally. The mobile account navigation now wraps links when needed and keeps their existing destinations.
- Dispatch Map mounted a second, zero-size overview donut in its hidden desktop panel on phones. A separate Base UI interaction returned focus to the document body after cancelling New delivery. Native visibility, selection, scrolling and focus are checked independently.
- The Atlas phone navigation passed all 40 scoped cases. Desktop Sera showed a 2px button overhang below the navigation rule in both foundations, with visible labels, reachable centers and 17px before the next card. The paired Nova desktop and phone captures matched the official account navigation position and widths. Sera's desktop underline remains a style-specific observation.
- On the official Atlas desktop account page, Settings has a 28px-high gray sidebar background. In the equivalent local profile, both foundations kept the inactive color, including after switching account sections with the pointer away from the sidebar. The footer now uses the native SidebarMenuButton active state for all three account routes.
- In both foundations at 390px and a 32px browser default font, the Atlas Profile photo Remove button extended to 457px beyond the form edge at 366px. Both controls fit at 16px. The phone action group now wraps inside the card.
- The 390px Dispatch toolbar clipped its New delivery icon in Vega, Maia, Luma and Sera on both foundations. Sera also clipped Exceptions. The toolbar now wraps when the native controls need a second row. All 16 style and foundation combinations passed the bounds and keyboard focus checks. Sera at 320px and 390px retained a visible map canvas below the toolbar, and desktop retained the full New delivery caption.
- At 390px in the public Quick Create Entry preview, the selected Brief tab shows Status and Assignee on one row, Due date and Priority on the next, and Labels above the footer. The local Nova dialog stacked all five properties and required scrolling to reach Labels. Brief selection and focus worked on both local foundations. At 320px the five controls still need the available row width. Both phone widths are checked independently.
- The public Quick Entry form has seven separate keyboard-focusable field-help buttons at 390px and 1440px. Each displays field-specific text on hover or keyboard focus. The local form had captions and working controls but omitted those hints. Its new help buttons sit outside each native label.
- Before the picker repair, closing Assignee, Due date, Priority or Labels with Escape in Base UI sent focus to the outer Quick Entry dialog. The four Radix controls restored their triggers. The native close callback now restores the corresponding connected button before the popup unmounts.

- Miro's public Procedure Mix uses Completed and Scheduled for the legend, pointer tooltip and keyboard tooltip. The local legend matched, but both foundations displayed Blocked and Watched for the same bars at 390px and 1440px. In the local fixture the Checkup values were 41 and 75, and the next keyboard category, Scaling, had 36 and 89.
- The Quick Entry phone properties now wrap by the space their labels need. Across 80 checks the eight styles retained readable controls, including Sera at a real 32px browser default font. The historical 72.25px Nova height difference was resolved by the measured spacing repair below; a fresh November 30 reference and current-source check confirms 661px at 390px and 621px at 1440px on both foundations. The field columns and their 32px–358px outer bounds match.
- After the Procedure Mix repair, both foundations retained four legible ticks at 320px and 390px and all eight at 1440px. In all three viewports keyboard users could read every category and both fixture values. The chart uses the same colors and names in its legend and tooltip.
- The gallery contained 21 templates but the header and sidebar on the home page both displayed 18. The navigation badges now read the same catalog as the gallery.
- On the public Roster dashboard, pressing Enter on Time reveals links to Time off and Timesheets. The dashboard stays on screen until a child is chosen. The same action in both local foundations went directly to Team calendar and offered neither destination. The calendar remains an existing local workflow with its own date and event coverage.

- Actions `46118601815` found one Dispatch Map regression in Nova at 390px. The default toolbar rose from 65px to 89px because its controls and three 8px gaps needed 367.55px in a 366px row. All four groups still accepted clicks.
- The mobile toolbar now uses a 6px horizontal gap and retains the 8px vertical gap. The default 65px check and its original Fleet and List interactions passed. Both foundations passed the eight-style checks for visible controls and usable map space. Nova, Lyra and Mira fit one row at 390px. The other five styles wrap.

- The initial routed implementation exposed two buttons for the Time destinations. The public sidebar supplies anchors with usable URLs. Both local foundations failed the native link check on the first candidate. The regression exercises a Control-click in a new tab and keyboard navigation in the collapsed menu.
- At 1440×1000 the public Roster Timesheets screenshot includes all ten people and pagination. Both initial local builds showed 70.7px rows. The pagination ended at 1028.17px and was reachable by scrolling. At 390px the public view showed six complete rows and part of the seventh. The local frame showed five complete rows and part of the sixth.
- A single-day Time off entry on the 390px local month view displayed its dot and portrait with no visible title characters. The public view retained an abbreviated name. The desktop month picker also placed the Previous month arrow over its caption.
- The public Quick Entry Brief measured 661px high at 390×844 and 621px at 1440×1000. Both local foundations exceeded each height by 72.25px. Measurements located the excess in the top inset, header and form spacing, field labels and gap before the footer.
- The updated Nova Brief matches both reference heights on each foundation, including the header, body, property grid and footer bounds. The template keeps the selected site font. Natural tab text widths differ between the tested local Geist and public Inter fonts.
- In the public Revenue Map and both local foundations, the Enterprise filter opened and selected on phones and desktops. All 13 regional controls remained available and the document fitted the viewport. The local region and segment values come from the project's original revenue fixtures.
- The updated Timesheets rows measure 66px. The pagination footer ends at 954.14px at 1440×1000. At 390px six rows are fully visible and the seventh is partially visible. The public Time pages also expose a linked breadcrumb, and the week picker joins three controls edge to edge with a trailing calendar icon. Both features have dedicated route and geometry regressions.
- In the downloaded Base UI Quick Entry, pressing Escape immediately after opening Labels left the combobox expanded when its trigger still held focus. The trigger now closes the open native popup. The dedicated keyboard check follows both the trigger and input focus paths on each foundation.

- In the old Base UI phone workflow, the “Leave updated” notification intercepted the center of the enabled Delete button. Roster now shows the update in a live status beside the page heading. The full booking, edit and deletion sequence passed at 390px and 1440px on both foundations.
- Opening the legacy Team calendar event, pressing Escape, and clicking an empty August 14 cell within 180ms dropped the new press in the old Base UI build. A new pointer press on a slot now retires the previous chip press. Rapid slot creation and genuine cross-week dragging were verified separately.
- The mobile dashboard previously exposed the displayed calendar date as its accessible button name. A candidate changed the name to “Open team calendar”, which broke the existing mobile dashboard regression. The date is restored as its name, with the calendar action described by its title.

- On both official Timesheets viewports, Sign off 21 is a text button and the seven 112px weekday headers center labels such as “Mon, 20 Jul”. The employee cell has a 16px left inset, a 32px portrait and a 10px gap before the name. The earlier local grid showed a leading check, omitted the comma, aligned the weekday headings left and used smaller portraits.
- In Base UI Quick Entry the same open-trigger Escape issue also affected Status, Assignee, Due date and Priority. Each failure used a trusted key event with focus still on the expanded trigger. Status, Assignee and Priority closed normally with focus in their search fields. Due date uses a list of preset dates.

- A second Atlas desktop comparison found that the public default and local Nova in both foundations align the account tab and navigation rule at y=174. Local Sera paints its active underline 2px lower. Top, center and bottom clicks and keyboard navigation all worked on the three tabs, with 18px before the next card. The public account pages did not expose a Sera preset control during this review.

- The public Strata General page let an anonymous visitor turn Show tooltips off. After navigating to Monitors, Refresh still displayed a hint on hover and keyboard focus. Returning to General showed the switch on again. On the same General page the visible Sync from Stripe header control showed no hint on hover with the setting on, so that control could not establish an immediate off-state effect.

- The initial Category Margin audit (data-grid-advanced-24) reopened the default view. At 390px and 1440px, the public block starts inside Apparel. Back goes up to Fieldline and a visible department cell drills down again. Both local foundations initially show All departments and support a Home drill and return. At the same department depth, the public phone header starts at y=319 and the first product starts at y=415. Locally they start at y=790.5 and y=822.5, with no complete product row visible at 844px height. The public desktop header starts at y=283 versus y=511.25 locally. The local summary card, stacked controls and second table header account for the displacement. The follow-up will retain Bricklane’s independent department and product data.

- In the public Category Margin preview, switching from Months to Drivers keeps the same eight displayed row identities and the current department. At 390px the table header moves from y=319 to y=285, and at 1440px it moves from y=283 to y=249. In Months each of the twelve month columns carries margin, month-over-month and year-over-year values. Drivers uses net sales, year-over-year sales, quarterly performance, stock cover and sell-through, and variance from plan. Switching back restores the month columns without a second drill-down.

- The adjacent Brand Scorecard (data-grid-advanced-25) also needs a first-screen layout correction. In a fresh Nova comparison, the public table begins at y=171 on a 390×844 phone and y=103 on a 1440×1000 desktop. Both local foundations begin at y=849.75 and y=483.25 respectively. The public phone already shows brand headers, the portfolio chart and scorecard values. Locally the page spends the entire phone viewport on the separate summary, filters and second frame header. Local fixture counts and values remain independent.

- In the first compact Category Margin build, both Nova phone previews showed three monthly readings within each button. The other seven styles failed that check on both foundations. In Mira the percentage started at y=419.25 above the product row at y=423, and the year-over-year reading ended below the row at y=471.75. In Sera the button measured 94.58px in a 60px month column. All four local products fit in the viewport in each style.

- The revised Category Margin Months view matches the public table-header position on both foundations at 390px (y=319) and 1440px (y=283). On the phone the 356×512 scrolling viewport starts at x=17 and y=134. It shows three complete product rows and part of the fourth. All twelve monthly values, monthly movements and year-over-year movements remain available through horizontal scrolling. The first product now starts at y=415 on the phone and y=379 on desktop, with 64px rows on both foundations. The mobile row actions come immediately after the twelve core month columns, before the supplemental financial columns. All local financial controls remain reachable.
- The eight phone styles on both foundations passed the monthly text bounds, native Months and Drivers switching, drill-down, horizontal scrolling and keyboard checks. The 20 permanent Category Margin and adjacent Brand Scorecard browser tests also passed, including financial edits, exact CSV, deletion, Undo, keyboard return and two real starter ZIP dependency checks.

- A real standalone download exposed a packaging error that the gallery missed. All four Category Margin and Brand Scorecard ZIPs contained a Category Margin import of the free Toggle Group adapter but omitted the adapter file. The untouched Radix Category Margin download failed strict TypeScript at that import. The block source collector now includes the existing adapter. Its bytes and foundation-specific Toggle Group implementation are checked in the actual downloads. All four fresh archives passed source, media, licensing and import checks.

- A second public Brand Scorecard comparison exercised Months → Styles → Months by pointer and keyboard at 390px and 1440px. Styles replaces the monthly chart and its portfolio summary with profit by style. The eighteen original scorecard rows stay in place. Months restores the previous chart and row values. On the phone the public scrolling viewport is 356×512px and its first body row starts at y=395. The Bricklane portfolio has four brands and eight metrics backed by local records.

- The Brand Scorecard candidate showed a clipping issue at both widths. Hovering the Storage basket plot point opened a tooltip but the brand column cut off the product name and profit. A separate check of the downloaded starters revealed a mobile sheet issue. At 390px, a horizontal wheel gesture moved the sheet by 39px on both foundations and shifted the title from x=17 to x=−22. The same sheet serves Category Margin and Brand Scorecard.

- At 390px and 1440px, both foundations now start the Brand Scorecard table at the public y=171 and y=103 positions. Each of the eight local metrics occupies a 28px row. The real point tooltip shows the full product name and amount beyond the column edge. In the financial detail sheet, horizontal gestures leave the title in place while the tab list scrolls on narrow phones. The scorecard passed 32 checks across eight styles, two foundations and two widths. The sheet passed another 16 checks at 320px.
- A subsequent side-by-side review identified a remaining difference in the initial desktop and phone chart. The reference opens on Markdown, uses a distinct color per brand, and displays the highest, median and lowest portfolio values. The local Months view opens on weekly net sales ranges, uses one color for those ranges, and shows the period and metric in the portfolio column. The local monthly records contain discounts and sales amounts for calculating markdown.

- The public Charted line selector stays available in both modes. In Months, choosing Profit per Style keeps the month chart and shows monthly high, median and low profit per style. Switching the top control to Styles shows individual product styles and their period profits. Choosing Net Sales from the selector while in Styles switches back to Months. Re-selecting the already checked Markdown option in Styles also returns to Months. The eighteen body rows remained identical throughout the five observed states. Hovering any of the three marks for one brand in Months showed the high month, median monthly value and low month for that brand.

- The scorecard body has a separate open difference. The public desktop uses section summaries and rank rows for Sales, Margin, Customers and Stock. At 390px it keeps the rank rows in the scrolling metric table. The local eight-row table has individual financial metrics, a colored cell comparison and a spread column. A future body review should verify the section controls, ranking rules and spread against actual local records. The present ledger does not contain independent orders, customers, review ratings or stock-age records.

- The revised scorecard opens on Markdown. The two foundations render all three monthly marks against a shared scale. Confirming the already checked option from Styles returns to Months with pointer or keyboard, and dismissing the selector keeps Styles selected. In Nova, all four labels fit inside the scale SVG at 390px and 1440px and align with every brand grid line. The first metric row starts at y=395 and y=327 respectively. The local ledger supplies seven monthly measures. Weekly ranges remain available as an additional choice.

- At 390px the Sera brand buttons lost letters to preset padding and tracking, and the rightmost Spread sorting control exceeded its column in Sera and Nova. The corrected headers preserve the original columns, show the complete labels and keep the tooltip and sort controls usable. Six of eight cases reproduced clipping on the previous build. All eight passed on the repaired build, including scrolling to the last column, opening a brand review, returning keyboard focus and restoring the original sort order.

## November 25 review

- Quick Entry's invitation actions overflowed their card in both foundations at 320px in Sera. The Save invitation draft button extended to 493px. Narrow actions now wrap inside the card. All 20 native checks passed across both foundations, eight styles at 320px, Sera at 390px and desktop Nova. They include both button labels, pointer hits, save, dismiss and focus return.
- The Echo theme picker now highlights the natively checked radio on both the account menu and the General tab. On the previous version, Base UI reported the correct selection without a distinctive background, icon color or shadow. Nova desktop and Sera mobile passed on both foundations after the fix.
- Margin's invoice, collection, journal and approval-rule edits now survive finance-page navigation in the same workspace. Eight cross-page tests failed on the deployed baseline and passed after the change. A separate 390px review found that the second row of Receivables filters overlaps the invoice-created feedback.
- Rechecked the 16 original 320px Cohort editor captures from November 24. Full Name, Job Title and Location are legible in the six frames previously flagged during visual review. OCR also reads all three captions in every capture. These frames do not establish a missing-text defect.
- The public catalog still lists 79 block categories and 21 templates. Both catalog pages returned HTTPS 200. Chromium rejected the certificate before rendering either page, so this check supplies catalog evidence only.
- Atlas, Miro, Surge and Drive use a native radio for each account theme. At 1440px and 390px on the previous production build, all eight Radix cases showed the selected background, while all eight Base cases changed theme without highlighting the selected option. Selection now follows `aria-checked`. Drive also kept its visually hidden radio in the flex row, reducing each theme SVG to 2×16px in both foundations. Taking the radio out of the flex layout restores the 16×16px icons.
- Dispatch Map used the same Radix-only selector for the highlighted route stop and reassignment card. Both Base UI radios had the correct state while the stop dot and card lacked their selected colors. The two local CSS rules now follow the checked radio after pointer or keyboard activation. The map exercise uses the local map style fixture.
- Margin Receivables tabs now size to each row. At 390px the 51px-high wrapped triggers previously covered the confirmation for a new invoice. The corrected triggers measure 26px in Nova, and the entire confirmation remains unobscured. Both foundations also passed the 320px check for all eight styles.

## November 24 status

- Cohort's Job Title, Department and Employment Type captions activated
  their help buttons in both foundations. Each affected caption now
  uses the existing Label bound to its Input or Select trigger. The tooltip
  keeps a separate button. The phone regressions verify native caption
  activation, keyboard dismissal of the Radix Select and the independent
  Job Title help tooltip.
- Strata Calendar gave the active date less than 1px of room in Sera at
  320px. New event and Ownership also extended past the viewport. The
  existing free EventCalendar gives the mobile date its own row, wraps
  filters as needed and fits the complete New event label in the header.
  The 20-case browser check covers both foundations, eight styles at 320px,
  Sera at 390px and desktop Nova. Date movement, full control bounds, and
  keyboard return focus in the Sera regressions passed.

## November 23 status

The current public catalog comparison covers 687 block entries and 21 template
entries. All are registered locally. Bricklane also retains the historical
Deploy Board. Signal has a local implementation with ten views. Its independent
reference preview still returns HTTP 403 in the cloud environment, so the
public detail page supplies the available reference evidence.

- Cohort's Manager picker returned focus to its help button after selection.
  On Base UI, Escape also left focus on the editor sheet. The Manager row now
  keeps its help button outside native label activation and restores focus to
  the picker on close. The original keyboard and pointer checks passed in ten
  contexts, including Nova and Sera at 320px and 390px, with the draft intact.
- Strata Monitors clipped New Monitor and Create Monitor in Sera at 320px in
  both foundations. The narrower header trigger preserves its full caption,
  and the footer wraps its original actions within the sheet. Two permanent
  tests check the visible labels, hit targets, validation and focus return.
  The 20-case browser matrix passed both foundations and all eight styles at
  320px, plus Sera at 389px and 390px.
- Cohort's editor footer placed Reset 16.7px beyond the left edge of the
  320px Sera viewport in both foundations. Phone footer actions now wrap
  when their native widths exceed the space in the sheet. The two permanent
  tests reproduce the old clipping and verify full hit targets, Reset's draft
  restoration and Save changes on the repaired editor. Both Manager tests
  also pass with the resized footer. The four native Edit and Add checks
  cover both foundations, full labels, form scrolling and persisted inputs.

- Drive navigation now uses the true Radix and Base link compositions in
  `33598b3`. Both download projects completed a fresh install, strict build
  and browser check. `448bfcc` updates the affected Filebox source assertion.
- Filebox New Folder restores Escape focus in `71081b8`. The standalone Base
  download was tested after a fresh install and strict build.
- Surge's mobile purchase-order breadcrumb and pagination were repaired in
  `8462a0a`. The scoped browser run covered both foundations, four widths and
  the real source export.
- Strata Overview now uses 8px card gaps and content-sized metric panels on
  phones. Fresh Nova measurements under both foundations move Next Run from
  720px to 700px, compared with about 694px in the archived reference. All 16
  phone style checks and two desktop controls passed, including New Job
  keyboard entry and return focus. The selected CSS matched both actual ZIPs.

- Cohort's save confirmation covered enabled Working week buttons after a
  second edit at 320px and 390px in both foundations. Phone settings now use
  their existing live save status in the footer. Both 390px Sera regression
  cases failed on the original build. All six phone cases passed on the fix,
  along with both desktop confirmation checks and both exact source/ZIP checks.

- Quick Entry's selected Action label was clipped at 320px in Nova and
  fully hidden at 320px and 390px in Sera. Home selected it while the list
  remained at scroll position zero. Starting the existing ReUI TabsList at
  the leading edge restores the label and native hit target. All eight phone
  tab cases, eight Status popup cases and two Nova desktop checks passed.

- At 1024px the official Strata Overview renders four metric cards in one row.
  Bricklane's two rows pushed Jobs down to 508px. The 1024px column breakpoint
  puts Jobs at 312px with four readable cards. All 16 foundation/style cases
  passed metric text bounds and New Job focus checks. The 1000px and 1101px
  Nova controls also passed. Both actual downloaded projects contain the exact CSS.

## Confirmed findings and assignments

| ID         | Priority          | Surface and observed difference                                                                                                                     | Owner / status                                                                                                            | Acceptance                                                                                                                                                                    |
| ---------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BLOCK-V01  | P2                | Job Schedule attention cards demote the risk headline and omit remaining work hours; the local hierarchy and card height differ from the reference. | `job_attention_qa`: V01 fixed; 22/22 Nova cases passed across both foundations and widths.                                | Risk is the main heading; real local remaining hours are visible; card actions still open or update the correct job at desktop and phone widths, under both UI foundations.   |
| BLOCK-V02  | P2, fixed locally | Job Schedule lacked the common direct type/state/risk filter entries.                                                                               | `chart55_mobile_fix`: original22 passed; full55 first52/55, then rebuilt5270 targeted3/3; all24 filter images reviewed.   | Real query/search/paging/count/reset behavior, original22 fixtures preserved, six creatable types, global risk counts and honest empty state; exact-SHA CI still required.    |
| BLOCK-V03  | P3, fixed locally | Job Schedule row density, date-column width and button sizing differ.                                                                               | `chart55_mobile_fix`: 5280 corrected-oracle18/18, unchanged22/22 and risk3/3; 28 new images inspected.                    | Matching48/32px outer spacing retained; rows48px, phone dates37px, native scrolling and two-foundation/eight-style toolbar coverage. Exact-SHA CI remains separate.           |
| BLOCK-V04  | P3, fixed locally | Job Schedule phone Add Job frame and columns differed.                                                                                              | `atlas_header_fix`: final5270 first-run18/18 with copy included; all22 matrix images and2 dynamic-state images reviewed.  | Both foundations, all8 phone styles plus Nova desktops; fields, internal scroll, footer, native keyboard and opener focus remain usable.                                      |
| VT-MAN-001 | P2                | Manifest phone Inventory velocity category ticks collided; the first responsive repair left too little tail-label safety space in CI.               | `manifest_axis_qa`: 5260 first-run 10/10 plus both foundations' Inter/Arial fallback probes passed; exact-SHA CI pending. | No tick collisions or clipping; final phone category remains Outerwear with at least 2px real inner clearance; all bars, accessible data and default chart behavior retained. |
| VT-ATL-001 | P2                | Atlas phone date control begins above the viewport and Export extends below its header.                                                             | `atlas_header_fix`: pushed `c96fb36`; 32 cases passed, including all eight phone-header styles.                           | Date/Export stay within the viewport and their own header; fix the local clipping without reproducing the reference's separate horizontal-overflow issue.                     |

Atlas phone Threat Vectors has a much smaller, 0.1953px Beacon/Day0 tick overlap (P3); Manifest's confirmed overlaps reach 20.1987px. The coordinated opt-in repair is verified under both foundations at 390px and 1440px. All nine Atlas categories, both series and their accessible data remain. `manifest_axis_qa` owns the shared chart change; the Atlas consumer was coordinated with `atlas_header_fix`.

`BLOCK-V05` (P2): Working Agreements phone hid the earlier 21 of 26 weeks. The reference retains all 26 weeks in an internally scrollable matrix; the local view stopped keyboard navigation at August 31. `chart55_mobile_fix` restored all weeks, the default five-week viewport and accessible historical scrolling/keyboard navigation. Candidate 5200 passed the complete four-case Nova suite across Base/Radix and desktop/phone after an initial cold-entry failure and a passing focused recheck; the failure evidence is retained. Ten fresh screenshots were inspected. Committed and pushed in `7334f6c`. See `docs/qa/2026-11-12-chart55-mobile-history-fix.md`; full style-matrix, source-export and CI deployment gates are separate.

Evidence and capture limits are recorded in the corresponding audit reports:

- `docs/qa/2026-11-12-block-visual-audit.md`
- `docs/qa/2026-11-12-template-visual-audit.md`

The Blocks audit now includes both Job Schedule and Working Agreements at desktop and phone widths, including observed overlay/focus and horizontal-scrolling behavior. It does not cover every block.
Manifest and Atlas audit coverage must be read from the template report rather
than extrapolated to their entire applications.

The November 23 Project Budget review found that a 288px health card exceeded
its 286px rail at a 320px viewport. The rail now shows the full 254px first card
and exposes 20px of the next one. Long captions wrap at narrow widths. Both
foundations passed eight styles at 320px, including native Tab and arrow-key
scrolling. Four wider layout checks and eight focused browser and source tests
also passed. The existing free Frame, Chart and Progress remain in use.

`BLOCK-V06` (P3): fresh two-foundation Nova phone images still lacked the
reference's four input placeholders and empty Due Date explanation. The
Create-only consumer now supplies those strings through its existing free
Input/Field composition, preserving dynamic planned-finish text and Edit/Crew
behavior. Final5270 repeated and passed all eighteen layout/keyboard cases
with the added height, and both foundations' real type/start selection updated
the dynamic planned-finish text correctly. All22 fresh matrix images and two
additional dynamic-state images were viewed; this scoped copy task is closed. See
`docs/job-schedule-create-layout-2026-11-12.md`.

## November 12 catalog snapshot

The November 28 catalog check found 21 public templates and 21 local entries, including Signal and Strata. The table below records the original assignments. Signal’s independent visual comparison still depends on access to its preview.

The saved public official catalog contains twenty actual template cards; the
local catalog now has nineteen after the public Strata milestone `2a933fd`.
The original two missing entries are tracked below. The other eighteen names,
categories and normalized public preview URLs previously matched individually;
official Dashboard now has seven entries versus six locally, while the other
categories match. The private
20-entry mapping is in `/tmp/template-catalog-completeness-2026-11-12/`.
These entries require public preview inspection and actual free-component
implementation, not only copied card labels:

| ID           | Priority | Official entry                                                                             | Status / acceptance                                                                                                                                                        |
| ------------ | -------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TEMPLATE-C01 | P2       | [Signal — Product Analytics](https://reui.io/template/signal-analytics), TanStack Start    | Missing from local catalog and implementation; capture its public preview states before assigning an implementation.                                                       |
| TEMPLATE-C02 | P2       | [Strata — Observability Dashboard](https://reui.io/template/strata-observability), Next.js | Public implementation registered and pushed in `2a933fd`; independent route, interaction, source and style acceptance remains explicitly scoped in the integration report. |

This is an identity/presence check, not a visual or functional acceptance of the
other eighteen templates. Reference imagery remains private audit evidence.

Strata now composes thirteen observed product routes plus the observed sign-in
and sign-up destinations. Root owns the public shell/contract. The independent
modules, local workspace/account behavior and public entry are implemented;
completed rendered scopes and outstanding acceptance are recorded in
`docs/qa/2026-11-12-strata-public-integration.md`. Registration does not establish
complete visual or functional acceptance. Signal remains the only missing entry;
its confirmed preview host is still outside the currently enforced allowlist.

Job V03's first18-case attempt had2 passes and16 failures from two confirmed
new-test oracle errors: desktop fluid columns versus phone nominal widths, and
the visible-text accessor on a style element. Evidence is retained. The corrected
spec passed18/18, followed by unchanged original22/22 and risk/complex3/3 on5280;
runtime stayed frozen throughout. See
`docs/qa/2026-11-12-job-schedule-density-fix.md` for exact boundaries.

## Related release gates

- `STRATA-SET-02` (P2, fixed and locally verified): after the Radix390 Account
  Security shortcut, the selected Security tab is clipped at the right edge of
  the horizontal tablist; only its icon and initial letter remain visible.
  The same Base flow reveals the complete selected tab. The26 original cases
  passed routing/selection/sidebar assertions but did not require full selected
  tab visibility. The consumer now reveals the selected tab and fixes focus
  geometry before its color transition. Independent5461 passed all22 original
  reviewed v3 cases across both foundations/five direct and shortcut tabs/native
  keyboard paths;42 images and22 complete traces were inspected. The old red,
  real Radix list-entry diagnostic and first paint failure remain preserved.
  Scope and test-oracle evidence:
  `docs/qa/2026-11-12-strata-selected-settings-tabs.md`. Original evidence:
  `/tmp/strata-public-parent-remaining26-native-5450-20261112/native-results/public-parent-native-v3-ra-8b839-ic-mount-and-settings-query/account-security.png`.

- `COHORT-SET-01` (P2, fixed and locally verified): the true Base5422
  Working group row is362.1875px wide at x34, ending396.1875px, while its clipping
  FramePanel ends373px with overflow hidden. The original phone trace visibly
  clips Sunday. Both original Base desktop/phone behavior cases passed, but
  they never asserted containment or hit ownership for all seven days. The
  consumer now constrains and wraps the existing group. Independent5460 passed
  all16 phone cases across both foundations/eight styles and the original two
  Base flows;36 screenshots were inspected. The new old5422 red also proved
  Sunday's full box exceeded its clipping edge8.1875px while all centers hit.
  See `docs/qa/2026-11-12-cohort-working-week-containment.md` for permanent
  coverage and scope. Official visual equivalence is not established. Preserve the original
  trace and its two behavioral passes separately from this defect. Evidence:
  `/tmp/cohort-genuine-base-5422-native-20261112-200530/trace-frames/phone-working-saturday-hover.jpeg`.

- `COHORT-SET-02` (P2, fixed and locally verified): both Sera 390 foundations
  compressed status to 27.40625px; original live text Ranges overlapped Discard
  by 9.0625px (`changes`) and 10.375px (`Unsaved`). Both first-red results and
  their native behavior passes remain preserved. The existing mobile footer
  and action group now wrap. Independent 5462 passed all six unchanged new
  cases across both foundations/Sera 390+320/Nova 390;18 images and six complete
  traces were inspected. The permanent six-case extraction preserves every
  helper/test body and passed its two-case adapter, with six further images
  and two traces inspected. Those two overlap the six; they are not eight
  distinct cases. Saved success toasts remain visible over part of the lower
  disabled action area; all status-fragment centers now hit the status.
  Other section footers/styles, desktop and official exact Sera layout remain
  outside this gate. See `docs/qa/2026-11-12-cohort-settings-footer.md`.

- `STRATA-SHELL-01` (P2, fixed and locally verified): the old5421 phone
  account popup overflowed to right455px, clipping its email and Theme controls.
  The consumer now opens above its trigger on phones with8px collision padding,
  retaining desktop right placement. Candidate5422 passed the four-context
  additive Nova gate and the same four extracted permanent regressions; the
  permanent run retained full traces and all eight new images were inspected.
  A separate first-run48-case matrix passed both foundations/eight styles for
  desktop Theme, phone Workspace and phone Account; all96 images were inspected.
  Full popup/email/control bounds, actual center/icon hits, pointer Theme changes,
  native keyboard selection, Escape and opener focus passed in their stated
  flows. The overlapping Nova contexts are not additional distinct coverage;
  other Strata routes and complete-template acceptance remain separate.
  Candidate5421 red evidence is unchanged. Scope:
  `docs/qa/2026-11-12-strata-public-integration.md`; final matrix:
  `/tmp/strata-shell-style-matrix-v3-native-5422-20261112/handoff.md`.

- `STRATA-GEN-01` (P2, local functionality gap; reference behavior partly observed):
  seven visible General preferences currently update only React form state:
  date format, first day of week, auto refresh, Markdown, timestamp display,
  reduced motion and tooltips. Calendar still fixes Monday/UTC; timestamp
  renderers, tooltip consumers and motion policy do not read these choices.
  Theme has a real global-theme path, and Landing page is used by the local
  auth continuation. `foundation_style_audit` owns the exact call-path audit;
  next verify the public anonymous reference's corresponding behavior and
  implement applicable frontend effects through existing free components.
  A changed selection alone must not be reported as a completed preference.
  A fresh anonymous reference probe subsequently selected Sunday, navigated
  through the real sidebar to Calendar, and returned to Settings. The reference
  still showed Monday19–Sunday25, and its selection had reset to Monday on
  return; four screenshots were inspected with no attempted write or runtime
  fault. This preference has no observed cross-page effect in that source
  flow. Treat it as an observed demo limitation rather than inventing a global
  Sunday requirement.
  The isolated official date-format flow subsequently confirmed a native
  DD/MM/YYYY selection. Unsaved Calendar New Event Starts/Ends/Due each
  remained “October 19th, 2026” before and after; returning to General displayed
  MM/DD/YYYY. The earlier date attempt stopped before selection because a
  closing sheet overlay covered Settings; a separately approved five-second
  real-pointer ownership gate preserved all original geometry checks.
  The already-completed timestamp flow selected Local time, found all ten
  actual EVT IDs with unchanged Time strings, then captured UTC on return.
  Both completed UI sequences **failed** their unchanged final health gate
  on `/settings` `net::ERR_ABORTED`; six screenshots per sequence were reviewed.
  The failed request's cause and contribution to the returned state are unknown.
  These are bounded source observations, not health passes or complete
  numeric-date/global-timezone contracts. No Save/Create occurred and the
  timestamp case was not repeated. Evidence:
  `/tmp/strata-general-dateFormat-pointer-ready-native-20261118-attempt-01/HANDOFF.md`
  and `/tmp/strata-general-timestamps-native-preference-20261112-attempt-01/HANDOFF.md`.
  The November 23 tooltip probe reached a Chromium certificate trust error
  before the official Settings page loaded. A separate certificate-verified
  HTTP request returned 200. Auto refresh, Markdown, reduced motion and
  tooltips remain individually unverified in the reference browser.
  On November 28, Chromium reached General with the normal system trust chain.
  With Tooltips checked, hovering Refresh displayed its hint. The association
  check did not resolve a linked tooltip, so the off state was not exercised.
  A separate Reduce animations check reached the initially unchecked switch
  and Date format control, then timed out before recording a popup animation.
  Neither run established how toggling the preference changes the public UI.

- Exact-SHA release status at22:17 UTC: current pushed main is
  `a0e1d3c7183e0d31d6c6fd8fa9eb38095b1c9769`; run `43314161973`
  has a successful build and all four browser shards still running. No deployment
  success is claimed for that SHA. The last confirmed successful Pages release
  remains `cb0dd5df45be89b0f192972522cd0939fbd8ff0e`, deployment `7746519113`
  at18:48:17Z. Earlier `c2efdbf` success remains historical; later push/build
  success does not establish a deployed preview. Public Strata was registered
  and pushed in `2a933fd`; its local scoped acceptance is recorded above.
- `STRATA-CAL-01` (P2, fixed; scoped public gate passed): the consumer now
  uses the observed07:00–20:00 time range and09:00 scroll target. Public5422
  passed all12 first-run Nova interaction cases across both foundations and
  desktop/phone widths; all24 images and12 full traces were inspected. Desktop
  scroll105/card y296 matches the reference; phone scroll116/card y325 includes
  the real36px public toolbar. The original5382 run remains8 passed/4 failed,
  including the duplicate Unpin locator errors. Bare desktop's actual68/final
  max69 and card y297 remain an unexplained separate1px follow-up; the public
  pass does not identify that cause. Seven other styles and complete Calendar
  acceptance remain separate. Scope:
  `docs/qa/2026-11-12-strata-public-integration.md`; exact geometry and old limits:
  `/tmp/strata-calendar-5422-native-20261112-bo9txfil/review-report.md`.
- `EXPORT-01` scoped fresh-package gate completed on the unchanged5390
  Radix/Nova Pulse export: native download, all258 member CRC/SHA checks,
  eight license/notice files, strict333-byte inline favicon including final LF,
  normal fresh install, original strict build and built-artifact smoke passed.
  Original archive and members were unchanged. Other libraries/styles/templates
  remain outside this result.
- `EXPORT-02` (P3, fixed; scoped native ZIP gates passed): the template
  collector now reads SVG bytes from actual raw modules. Radix/Nova Pulse5400's
  native original ZIP passed all258 members/249 repository-byte comparisons,
  closure/license checks and strict333-byte Drive SVG/favicon assertions. Its
  other257 members exactly match the prior5390 package whose fresh install,
  strict build and artifact smoke passed; those phases were not repeated on5400.
  True Base/Nova Filebox5452 separately passed its complete original native flow,
  all263 ZIP members/254 repository-byte comparisons and the actual333-byte Drive
  SVG including final LF. No standalone install/build was run for that Base ZIP.
  Historical319-byte/skip results are unchanged; the5452 pass does not validate
  the newer5453 Source picker or every foundation/style/template. Scope:
  `docs/qa/2026-11-12-template-svg-source-fidelity.md`; Base proof:
  `/tmp/filebox-base-5452-native-20261112-GFrjnt/final-handoff.md`.
- `EXPORT-02b` (P3, fixed; scoped original-package gate passed): the block
  collector now takes SVG bytes from actual raw modules, preserving the existing
  binary fallback. Candidate5430's real Radix/Nova Fleet Center/AppShell33 starter
  passed native download, all442 member CRC/SHA checks,433 repository-byte
  comparisons,21 SVGs,31 assets,24 license/notice records and strict333-byte
  inline favicon. Normal install, the unmodified strict build and the independent
  5441 built-artifact smoke passed; two smoke images were inspected. Original ZIP,
  members and built files remained unchanged. This is one block starter; Base,
  other styles/families and complete Source/Clipboard/single-file flows remain
  separate. Historical encoder-probe evidence is retained. Scope:
  `docs/qa/2026-11-12-block-svg-source-fidelity.md`; final original-package report:
  `/tmp/export02b-fresh-5430-20261112-je6v_eu0/final-original-project-handoff.md`.

- Fresh exact-SHA verification at14:00 UTC: `d127fb1` run `43218584940`
  completed build, all four browser shards and Pages successfully. Its successful
  deployment is7738573232. This closes that run's earlier chart/Lucent CI gate;
  the older failed runs below remain historical evidence. `7579c5f` run
  `43224303995` has successful build/browser1 with browsers2/3/4 still running;
  docs-only `72f69a3` run `43229592153` is pending. These later runs have not
  deployed and require fresh status checks.

- CI regression: the user supplied the sole failing test from Filebox run
  `43191814435` (665 other cases passed). `templates-source-round3.spec.ts`
  still expected the old three-file Roster order after Calendar became a
  promoted implementation. The fixture now asserts all four files while
  retaining the original Approvals DOM, real clipboard and ZIP-byte checks.
  Focused UI verification passed 1/1 in 13.4s, and all four members of its real
  original ZIP match disk bytes. See
  `docs/ci-roster-source-order-fixture-fix-2026-11-12.md`. The new exact-SHA
  Actions run and deployment still require verification. Detailed log downloads
  remain blocked by the current runtime policy; API metadata remains available.
- The subsequent exact-SHA run `43205749833` (`e8c18f3`) completed with build
  and browser shards 1/2/4 successful, shard 3 failed and deployment skipped.
  The user supplied the actual log: 686 passed and three failed. Lucent Services
  phone navigation did not unmount after Escape following Pin to top
  (`lucent-service-navigation.spec.ts:136`). Both foundations' Manifest phone
  tick bounds exceeded the existing 358px limit at 358.428558px
  (`manifest-inventory-velocity-native.spec.ts:143`). On rebuilt 5260, the
  chart fix passed all ten original cases plus four foundation/font probes;
  the Services test now proves native menu dismissal and trigger focus before
  the unchanged Escape assertion, and all four foundation/width cases passed.
  Original assertions and budgets remain; exact-SHA CI is still required.
  At 12:25 UTC, Host fix `c1c769c` had successful build/browser 1, failed
  browser 3 and running browsers 2/4 in `43211491500`; the responsive-button
  fix `994208f` remained queued in `43214196674`. Both still contain the
  unchanged 8px chart rule and pre-readiness Services test. This new candidate
  must complete its own CI; no new deployment is claimed.
- Job candidate 5250 completed the original/new first round with 33 passes and
  six failures. One original Base case proved an actionable stale toast could
  intercept Add Crew Day inside the next Sheet; the consumer now dismisses that
  notification on panel entry while preserving Undo. Other new-test failures
  concern inconsistent text accessors and an overlong multi-flow case; the
  initial Base menu-readiness hypothesis was later superseded by FSA-07 below.
  On 5260, the old 22 all passed and the full batch reached 52/55; a targeted
  recheck passed two of three, while the Base risk menu still failed Escape.
  Native event capture proved the shared cancellation bug. All failures remain
  in the evidence record. Rebuilt5270 then passed the original three-case Job
  regression, seven Base menu/nested-overlay cases, and all eighteen final
  layout cases with the added copy. This is staged acceptance with explicit
  source boundaries, not a claim of a full55/55 rerun on5270.
- Shared template source viewer (P2, bounded milestone fixed and locally
  verified): actual free CodeBlock/highlighter worker and `c-combobox-21` passed
  candidate 5458's original critical 3 and phone 4 flows, plus private core 26,
  natural cache 4 and genuine transport fault 2. Original raw/real Clipboard/file/ZIP
  checks and budgets remain. Four permanent focus cases are registered; their
  overlapping direct extraction 2 passed. Historical failures remain preserved.
  All-style/stable-matrix and exact-SHA CI/Pages acceptance are separate; the
  exported Base app's NewFolder Escape-focus smoke remains open. Scope:
  `docs/qa/2026-11-12-source-worker-cache-focus.md`.
- Every fix needs scoped rendered validation and an independent, reviewable Git
  milestone. Commit, push, Actions success and Pages deployment are separate
  states. Reference screenshots remain private audit evidence outside the
  application and downloadable source projects.

## Foundation and style verification

The user's follow-up makes real Base UI / Radix UI support and all eight styles
a priority: Nova, Vega, Maia, Lyra, Mira, Luma, Sera and Rhea. The dedicated
`foundation_style_audit` owner is reviewing primitive resolution, rendered
controls and overlays, settings persistence across navigation, and exported
project configuration. A selection label or a `data-ui-style` attribute alone
does not establish support. Representative coverage and any confirmed gaps will
be recorded in `docs/qa/2026-11-12-foundation-style-audit.md`.

Individual fix validations below are scoped to the styles they actually run;
two-foundation Nova coverage must not be described as a complete 16-combination
foundation/style audit.

### Findings from the foundation/style review

| ID        | Priority / state                        | Evidence and owner                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FSA-05    | P2, fixed; 16/16 verified               | At 1440px in Sera under both foundations, the Host Search shortcut extends 12.8125px beyond its button and overlaps Customize by 5.8125px. The overlapping point hits Customize. Button boxes themselves remain 7px apart. `lucent_current` completed the Host fitting repair and entry-focus restoration; all sixteen foundation/style cases passed on 5240 with the original budgets. See `docs/host-search-style-fit-2026-11-12.md`.                                                              |
| FSA-06    | P2, fixed; 32 states verified           | Non-Nova icon rules overrode responsive desktop auto-width. The shared style rule now preserves intrinsic caption hitboxes and mobile square icons; Handover also restores its actual opener. Both foundations × eight styles × two widths passed on 5240: 30 in the full attempt, then two unchanged Base/Rhea cases in a focused run after a click-navigation wait failure. See `docs/responsive-toolbar-style-fix-2026-11-12.md`.                                                                 |
| FSA-07    | P2, fixed locally; exact-SHA CI pending | A focused disabled Base Select option natively prevents Escape's default; an empty adapter callback object incorrectly canceled close. The shared adapter now requires an actual Escape callback before honoring cancellation, preserving explicit callbacks and native event identity. Real-source contracts passed 7/7 after a red baseline; 5270 passed the original Job three-case regression and seven Base menu/nested-overlay cases. See `docs/qa/2026-11-12-base-overlay-escape-dismiss.md`. |
| EXPORT-01 | P3, complete on fresh Pulse 5390        | A preserved real Pulse ZIP installs/builds but its console smoke fails on `/favicon.ico`404. Shared starter HTML now embeds the original Bricklane SVG favicon as a data URI; the decoded bytes match public/favicon.svg and theme attributes remain. The historical ZIP and failed smoke are untouched. The fresh Radix/Nova Pulse ZIP passed its install, build and browser smoke on 5390.                                                                                                         |

The core product interaction/persistence matrix passed 32/32 cases: two real
foundations, eight styles and two independent behaviors. The formal regression
is committed and pushed as `5b6f065`; this result does not close the two visual
findings above or the separate source-viewer performance gate. The audit report
records actual screenshot-review coverage, successful ZIP/default-source
subsets and incomplete Copy/single-file source chains separately.

`FSA-08` (P2): on5290 Radix/Vega phone, the real Limelight Trial Dialog closed
after Escape but did not restore its connected pricing opener. The consumer now
captures that real button and uses the existing Modal close-focus callback;
submission clears that reference and retains the original return to Home. Shared
Dialog/Modal code is unchanged. On fresh5300, Nova8/8 and twelve non-Nova phone
cases passed. Base/Sera's case expired after an anomalously slow successful
attribute check, before its Trial flow; this does not prove a Tabs focus bug or a
Sera Trial pass. Base/Rhea and original regressions are separately in progress.
Preserve the failed trace and remaining scope instead of claiming a complete
single-run matrix.

The subsequent original Base/Rhea case passed, as did all five scoped existing
regressions (four Radix, one Base after correcting its real native accordion
state locator). A separate diagnostic directly imported the unchanged Base/Sera
case with lightweight timing observations and passed its complete Trial focus
flow in8.0s. Its three images were viewed. This verifies that bounded flow in a
separate run; the original deadline and its unknown cause remain recorded.

Strata initial private integration found `SCV-01` (P2): the three Logs Frame
headers inherited a column direction, shifting the event table roughly90px
below the reference. The leaf CSS now preserves actual desktop title/action
rows and phone wrapping, using the correct free Frame description slot. A
separate phone sidebar width precedence issue produced292.5px instead of the
observed240px. Both repairs await the fresh5321 rendered check. Cross-review of
four local images also recorded five P3 differences in private
`/tmp/strata-core-5320-visual-review.md`; these are not a full-template verdict.

Pulse Dashboard business milestone: 5220 passed 16/16 Nova cases (Radix 11, Base 5), with actual free ReuiTrend and Progress. The historical preserved ZIP installs and strictly builds; its favicon-only console smoke failure and the separate current source-viewer gate remain open. See `docs/pulse-dashboard-free-primitives-release-2026-11-12.md`.

The first favicon generator check compared trimmed XML, which did not establish
exact byte equality: candidate5300 embeds332 bytes while public/favicon.svg has333,
including its final LF. Independent export review found this difference. The
generator now retains that LF and the strict check compares the entire decoded
string without normalization. Candidate5300 stays immutable; its actual ZIP gate
must not be called byte-identical. A later candidate and fresh ZIP still require
native download, original strict build and console smoke verification.

- `COHORT-SET-03` (P2, scoped correction locally verified; exact-SHA CI pending):
  main4d's broad mobile footer rule made the original phone Profile footer76px,
  violating the existing48px contract in Actions43320050985/browser1 and the
  unchanged frozen5458 first local red. Restricting the two selectors to the
  actual Working week section preserves all five declarations and the free
  Frame/Button/ToggleGroup. Frozen5466's unchanged original phone case passed
  once at354×48px. Its original permanent Working week footer six produced
  four passes/two Base failures only at the final status hit, where a normally
  exiting native sheet-overlay still covered the background after the dialog
  had become aria-hidden. Both traces later show the overlay unmounted without
  another interaction. A private test-only correction waits for zero actual
  sheet overlays after each existing Escape/hidden check using the original5s
  budget; all hit/Range/bounds/keyboard/30s/R0/fulltrace assertions remain.
  Corrected footer six passed their first native invocation on the same5466
  runtime, exit0 at23:33:27.600705Z,49.177s wall, without rebuild/phone repeat.
  All30 status hits/12overlay asserts/18viewedPNG/6complete auditedtraces passed;
  both full before/after2453source/1430artifact/1632sharedRuntime/12HTTP guards
  passed. Initial4/2 and the phone pass remain separate. Savedtoast still covers
  part of lower disabled actions; other Sera section footers remain outside
  the correction and visibly retain compressed status/320px Locations actions.
  See `docs/qa/2026-11-12-cohort-settings-footer.md` and
  `/tmp/cohort-footer-readiness-5466-six-native-20261112-attempt-01/`.

- `COHORT-SET-04` (P2, fixed in `2a6e38d`; original finding): Sera Locations/Departments
  footers compressed saved-status text; the 320px Locations actions extended
  right in the reviewed 5466 footer screenshots. The November 18 review records the dedicated two-foundation gate and the
  original 48px Nova Profile control. Evidence:
  `/tmp/cohort-footer-readiness-5466-six-native-20261112-attempt-01/`.
- `FILEBOX-FOCUS-01` (P2, fixed in `71081b8`; original finding): the unchanged original
  Base package installed and strictly built, but its first own-dist smoke failed
  New Folder opener focus after Escape. Login, popup and removal passed; Create
  was not reached and the actual focus destination was not captured. The
  original 263 members remain unchanged. The November 18 review records the subsequent consumer repair and standalone
  Base project smoke. Evidence:
  `/tmp/filebox-base-original-fresh-smoke-5465-native-20261112-p8z2nv7k/`.

- `DIALOG-12-01` (P2, fixed locally; exact-SHA CI pending): Base Nova desktop
  Quick Entry Status Escape removed the child popup but left focus on the
  parent DIV through the original 5s assertion. Candidate 5466's two Radix
  passes, Base Escape failure and unexecuted Base selection remain preserved.
  The single free ReUI Combobox 21 consumer now focuses its connected trigger
  before Escape/item-press unmounts the popup input, retaining native
  finalFocus, modality and portal behavior. Candidate 5467 passed the original
  four Radix/Base × Escape/selection cases; the direct permanent shared-test
  subset also passed Radix selection and Base Escape with original bodies and
  budgets. Coverage is Nova at 1440×1000; Quick Entry's exact event ordering
  remains uninstrumented. Other styles, phone, pickers, Filebox/export and
  deployment gates remain separate. See
  `docs/qa/2026-11-13-quick-entry-status-focus.md`.

## November 18 browser review

- Filebox New Folder return focus is fixed in `71081b8`. Both foundations
  passed the Nova desktop regression, and the independently installed Base
  download passed its own browser smoke test. See
  `docs/qa/2026-11-18-filebox-new-folder.md`.
- Strata Overview now displays the 99.5% SLO label and below-target markers.
  All 32 foundation/style/width combinations passed, as did the existing Cron
  regression. See `docs/qa/2026-11-18-strata-slo-chart.md`.
- Working Agreements historical-week access passed on 390px Nova and Sera
  under Radix and Base. On Sera, adjacent week controls measure 40px across
  in columns spaced 24px apart. On both foundations, real pointer clicks on the right edge
  of Apr 6, Jun 29, and Sep 21 opened the following week. Constraining the existing week button to its cell width fixed all 28
  edge-hit checks across Nova/Sera and both foundations. Luma also clipped the first button by 2px. The initial
  scroll now keeps all five buttons fully visible whenever they fit. Build
  5481 passed 16 phone cases, 16 desktop cases and four permanent regressions.
- Cohort Departments and Locations have a confirmed Sera footer overflow
  under both foundations. At 320px the status region has zero width and the
  actions extend 8.6px past the viewport. At 390px status text overlaps
  Discard. The scoped footer grid passed eight Sera cases across both
  foundations and both widths. It gives status 252px at 320px and 322px at
  390px. The Nova Profile header/footer retained their 52px/48px geometry,
  and six Working week controls passed.
- Lucent Services Workspace rows have the same 32px height locally and in
  the reference. Their centers advance 32px locally and 36px on the reference.
  The Services group has a separate 1px reference gap. Verify both groups,
  the collapsed rail, and a live style switch on Base and Radix.
- Manifest Inventory Velocity bars have a lighter stripe treatment and a
  different diagonal direction from the reference. Track this separately
  from category tick bounds. Compare a chart-scoped change on both foundations.
- Working Agreements source drawer timed out on the starter download in both
  original source tests. The header download worked on Base/Lyra and
  Radix/Vega. Verify the drawer download, copy and single-file actions on
  the original test path after isolating source viewer loading.
- Strata Services on the light reference has white inactive rows on a white
  sidebar. The local canvas was RGB 250 while inactive rows were white.
  Binding the Strata sidebar token to the background matched the reference
  and preserved the active RGB 245 fill. Eight paired Base/Radix cases at
  390px and 1440px covered system light/dark, hover, focus and navigation.
  Four existing account-popup cases passed. The initial focus comparison
  sampled an in-progress outline animation. The corrected check waited
  for the final ring color within the existing timeout.
- Lucent cadence verification passed on both foundations at 390px and
  1440px. Four baseline cases measured 32px rows with zero gap in both
  groups. After the scoped change, four cases measured 32px rows plus 4px
  gaps in Workspace and 1px gaps in Services. Two live Nova → Sera → Nova
  checks passed. The initial baseline locator missed the collapsible
  Infrastructure row and was corrected before the baseline measurements.
- Flowly's official Change access dialog closes on Cancel and restores the
  originating menu trigger. A fresh webhook endpoint selects only run.failed.
  Both behaviors now match on Base and Radix at 390px and 1440px. Eight
  targeted baseline failures became eight passes. Eight existing edit-flow
  checks and two actual starter ZIP source checks passed on the candidate.
- Prospect Database still had one Base/Rhea failure in run 44298655283.
  Escape and return focus were captured, but the preview document recorded
  no trusted pointer event. The desktop preview now omits its identity CSS
  transform, which allows Playwright to check pointer hits in an unscaled
  iframe. Baseline and candidate Sera/Rhea both passed locally. All six
  paired screenshots and the measured hit stacks matched. The historical
  click target remains unknown. Scaled previews retain their transform.
- Manifest Inventory Velocity now uses the observed 50% base fill and a single
  descending 1px stripe every 5px. The phone and desktop reference used live
  demo categories. Local acceptance retains all seven local categories and
  their accessible values. Four paint checks, two live style and resize
  checks and two Atlas default-pattern controls passed. Default shared
  pattern output was compared separately against the prior renderer.
- Working Agreements source drawer now loads its file viewer separately
  from the starter controls. Theme CSS is prepared when first opened.
  The block viewer and expanded CSS use the same worker-backed highlighting
  implementation as template source. Both original drawer tests passed
  including ZIP, full source, copy and single-file download
  (21.1s Radix/Vega, 17.7s Base/Lyra). Four Theme CSS interaction checks
  and 14 source and template regressions passed with the original timeouts.
- Strata Logs now shows striped event levels over a track for every bucket,
  including zero-count buckets. Keyboard and pointer tooltips use the
  bucket's UTC timestamp and counts. Eight light/dark desktop and phone
  checks on Base and Radix, four existing regressions and two permanent
  zero-count/UTC tests passed. Earlier candidates omitted two tracks or
  displayed Invalid Date. The local event fixtures remain independent.
- Surge Inventory now includes Purchase orders. Both foundations support
  direct navigation, search, status filtering, sorting, pagination, receipt
  into inventory, cancellation and Undo. With Draft selected, cancelling the
  last matching row returns focus to the search field. Sixteen targeted
  native cases and four source checks passed. The Base and Radix downloads
  each built and passed the filtered cancellation and Undo browser scenario.
  Mobile breadcrumb wrapping and pagination spacing remain visual follow-ups.
- Manifest's plot now displays the reference 10px dot grid at phone and
  desktop sizes. The repeating tile was calibrated against the saved
  reference raster. Four Base/Radix geometry checks and two default
  controls passed. Both foundations retain seven accessible inventory bars.
- Filebox and Filespace now expose the Drive button size and variant to the
  style selectors. Across both builds the Sera storage action now measures
  40px. Eighteen desktop and phone cases passed. A Base/Sera starter also
  passed a clean install, strict build and browser keyboard checks. The four file-view links also passed keyboard and new-tab checks on Radix and Base UI. The separate application rail rendered buttons for Drive, Workspace, Pricing and Settings. Middle-clicking Pricing did nothing in either local template. The public Filespace rail exposes an anchor and opens Pricing in a new tab. The public Filebox site redirected to its login screen during this review. Both local application rails now wrap native anchors in the shared ReUI sidebar control. Their hrefs use the active template route, mount and preset. Middle-click opens a separate tab, while ordinary navigation still closes the mobile sidebar and restores focus.
