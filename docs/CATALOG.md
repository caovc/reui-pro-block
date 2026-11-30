# Local implementation and public reference checklist

Updated 2026-11-23 from `src/data/catalog.json`. The local catalog has 688 blocks across 79 categories and 7 groups, including Bricklane's historical Deploy Board. The template catalog contains 24 workspaces as of 2026-11-30. See the current public catalog comparison in the [development and verification record](plans/continuous-replication-execution.md).

The 2026-11-02 audit found the same 672 block IDs in the sitemap, public metadata and all 79 category pages. The local snapshot matched all 672 IDs and short titles and included Bricklane's historical `solution-dev-ops-7` (Deploy Board). The November 11 update tracks the additions and the new Prospect Database route. [Update plan](plans/2026-11-11-catalog-update.md)

See the [public catalog audit](public-catalog-audit-2026-11-02.md) and [response URLs, timestamps and SHA-256 evidence](public-catalog-audit-2026-11-02.json). These are metadata findings as of the recorded fetch window, separate from implementation fidelity and release acceptance. The [follow-up plan](catalog-followup-plan-2026-10-26.md) records scoped validation, retained failures and the pending next CI and Pages deployment.

## Application / App Shell (36)

- [Icon Rail Dashboard](https://reui.io/blocks/application/app-shell/app-shell-1) — `app-shell-1`
- [Floating Sidebar Admin](https://reui.io/blocks/application/app-shell/app-shell-2) — `app-shell-2`
- [Project Tracker Sidebar](https://reui.io/blocks/application/app-shell/app-shell-3) — `app-shell-3`
- [Mail Inbox](https://reui.io/blocks/application/app-shell/app-shell-4) — `app-shell-4`
- [Calendar Contacts Hub](https://reui.io/blocks/application/app-shell/app-shell-5) — `app-shell-5`
- [Team Calendar Panel](https://reui.io/blocks/application/app-shell/app-shell-6) — `app-shell-6`
- [Environment Switcher](https://reui.io/blocks/application/app-shell/app-shell-7) — `app-shell-7`
- [Inventory Admin](https://reui.io/blocks/application/app-shell/app-shell-8) — `app-shell-8`
- [Team Presence Workspace](https://reui.io/blocks/application/app-shell/app-shell-9) — `app-shell-9`
- [AI Agents Console](https://reui.io/blocks/application/app-shell/app-shell-10) — `app-shell-10`
- [Operations Workbench](https://reui.io/blocks/application/app-shell/app-shell-11) — `app-shell-11`
- [Apps Grid Header](https://reui.io/blocks/application/app-shell/app-shell-12) — `app-shell-12`
- [Community Feed App](https://reui.io/blocks/application/app-shell/app-shell-13) — `app-shell-13`
- [View Toolbar Workspace](https://reui.io/blocks/application/app-shell/app-shell-14) — `app-shell-14`
- [Pinnable Favorites Nav](https://reui.io/blocks/application/app-shell/app-shell-15) — `app-shell-15`
- [Dual Sidebar Dashboard](https://reui.io/blocks/application/app-shell/app-shell-16) — `app-shell-16`
- [Model Picker Chat](https://reui.io/blocks/application/app-shell/app-shell-17) — `app-shell-17`
- [To-Do AI Assistant](https://reui.io/blocks/application/app-shell/app-shell-18) — `app-shell-18`
- [Scheduling Planner](https://reui.io/blocks/application/app-shell/app-shell-19) — `app-shell-19`
- [Webmail Client](https://reui.io/blocks/application/app-shell/app-shell-20) — `app-shell-20`
- [Resizable AI Chat](https://reui.io/blocks/application/app-shell/app-shell-21) — `app-shell-21`
- [Fleet Operator Console](https://reui.io/blocks/application/app-shell/app-shell-22) — `app-shell-22`
- [Team Project Switcher](https://reui.io/blocks/application/app-shell/app-shell-23) — `app-shell-23`
- [Ops Presence Console](https://reui.io/blocks/application/app-shell/app-shell-24) — `app-shell-24`
- [Mission Control](https://reui.io/blocks/application/app-shell/app-shell-25) — `app-shell-25`
- [Security Scope Console](https://reui.io/blocks/application/app-shell/app-shell-26) — `app-shell-26`
- [Route Search Sidebar](https://reui.io/blocks/application/app-shell/app-shell-27) — `app-shell-27`
- [Section Tabs Admin](https://reui.io/blocks/application/app-shell/app-shell-28) — `app-shell-28`
- [Section Tile Rail](https://reui.io/blocks/application/app-shell/app-shell-29) — `app-shell-29`
- [Top Navbar Admin](https://reui.io/blocks/application/app-shell/app-shell-30) — `app-shell-30`
- [Folder Tab Workspace](https://reui.io/blocks/application/app-shell/app-shell-31) — `app-shell-31`
- [Endpoint Protection](https://reui.io/blocks/application/app-shell/app-shell-32) — `app-shell-32`
- [Fleet Center](https://reui.io/blocks/application/app-shell/app-shell-33) — `app-shell-33`
- [Invoice Matching](https://reui.io/blocks/application/app-shell/app-shell-34) — `app-shell-34`
- [Whiteboard Workspace](https://reui.io/blocks/application/app-shell/app-shell-35) — `app-shell-35`
- [Observability Console](https://reui.io/blocks/application/app-shell/app-shell-36) — `app-shell-36`

## Application / Auth (20)

- [Photo Split Login](https://reui.io/blocks/application/auth/auth-1) — `auth-1`
- [Customer Quotes Login](https://reui.io/blocks/application/auth/auth-2) — `auth-2`
- [Magic Link Reviews](https://reui.io/blocks/application/auth/auth-3) — `auth-3`
- [Photo Magic Link](https://reui.io/blocks/application/auth/auth-13) — `auth-13`
- [Framed Password Login](https://reui.io/blocks/application/auth/auth-4) — `auth-4`
- [Workspace Sign-In](https://reui.io/blocks/application/auth/auth-14) — `auth-14`
- [Free Trial Signup](https://reui.io/blocks/application/auth/auth-5) — `auth-5`
- [Magic Link Logos](https://reui.io/blocks/application/auth/auth-10) — `auth-10`
- [Founder Story Login](https://reui.io/blocks/application/auth/auth-6) — `auth-6`
- [Split Testimonial Login](https://reui.io/blocks/application/auth/auth-11) — `auth-11`
- [Work Email Continue](https://reui.io/blocks/application/auth/auth-16) — `auth-16`
- [Magic Link Card](https://reui.io/blocks/application/auth/auth-7) — `auth-7`
- [Split Method Picker](https://reui.io/blocks/application/auth/auth-12) — `auth-12`
- [Photo Backdrop Login](https://reui.io/blocks/application/auth/auth-8) — `auth-8`
- [Rotating Quotes Login](https://reui.io/blocks/application/auth/auth-9) — `auth-9`
- [Invite-Only Sign-In](https://reui.io/blocks/application/auth/auth-19) — `auth-19`
- [Centered Magic Link](https://reui.io/blocks/application/auth/auth-15) — `auth-15`
- [Centered Method Picker](https://reui.io/blocks/application/auth/auth-17) — `auth-17`
- [Social Proof Login](https://reui.io/blocks/application/auth/auth-18) — `auth-18`
- [Centered Password Login](https://reui.io/blocks/application/auth/auth-20) — `auth-20`

## Application / Card (43)

- [Brand Logo Grid](https://reui.io/blocks/application/card/card-1) — `card-1`
- [Feature Highlights](https://reui.io/blocks/application/card/card-2) — `card-2`
- [Investor Profile](https://reui.io/blocks/application/card/card-3) — `card-3`
- [KPI Report Links](https://reui.io/blocks/application/card/card-4) — `card-4`
- [Integration Connector](https://reui.io/blocks/application/card/card-5) — `card-5`
- [Numbered Setup Steps](https://reui.io/blocks/application/card/card-6) — `card-6`
- [Detail Fact Tiles](https://reui.io/blocks/application/card/card-7) — `card-7`
- [Service Status Tiles](https://reui.io/blocks/application/card/card-8) — `card-8`
- [Applicant Record](https://reui.io/blocks/application/card/card-9) — `card-9`
- [Report Updates](https://reui.io/blocks/application/card/card-10) — `card-10`
- [Notice Cards](https://reui.io/blocks/application/card/card-11) — `card-11`
- [Quick Link Tiles](https://reui.io/blocks/application/card/card-12) — `card-12`
- [Partner Showcase](https://reui.io/blocks/application/card/card-13) — `card-13`
- [Delivery Tracking](https://reui.io/blocks/application/card/card-14) — `card-14`
- [Meeting Agenda Cards](https://reui.io/blocks/application/card/card-15) — `card-15`
- [Installed Integration](https://reui.io/blocks/application/card/card-16) — `card-16`
- [Shortcut Launcher](https://reui.io/blocks/application/card/card-17) — `card-17`
- [Source Link Cards](https://reui.io/blocks/application/card/card-18) — `card-18`
- [Crypto Price Quote](https://reui.io/blocks/application/card/card-19) — `card-19`
- [Help Center Guides](https://reui.io/blocks/application/card/card-20) — `card-20`
- [Project Deadline Cards](https://reui.io/blocks/application/card/card-21) — `card-21`
- [Upsell Promo](https://reui.io/blocks/application/card/card-22) — `card-22`
- [Uptime Monitoring Promo](https://reui.io/blocks/application/card/card-23) — `card-23`
- [Job Recommendation](https://reui.io/blocks/application/card/card-24) — `card-24`
- [Account Balances](https://reui.io/blocks/application/card/card-25) — `card-25`
- [Linked Metric Tiles](https://reui.io/blocks/application/card/card-26) — `card-26`
- [Application Summary](https://reui.io/blocks/application/card/card-27) — `card-27`
- [Shared KPI Panels](https://reui.io/blocks/application/card/card-28) — `card-28`
- [KPI Area Charts](https://reui.io/blocks/application/card/card-29) — `card-29`
- [Logistics KPI Tiles](https://reui.io/blocks/application/card/card-30) — `card-30`
- [Audience Reach Stats](https://reui.io/blocks/application/card/card-31) — `card-31`
- [Compliance Strip](https://reui.io/blocks/application/card/card-32) — `card-32`
- [Inventory Counters](https://reui.io/blocks/application/card/card-33) — `card-33`
- [Period Trend KPIs](https://reui.io/blocks/application/card/card-34) — `card-34`
- [Deal Invoice Tiles](https://reui.io/blocks/application/card/card-35) — `card-35`
- [Sales Outreach Counters](https://reui.io/blocks/application/card/card-36) — `card-36`
- [Company Snapshot](https://reui.io/blocks/application/card/card-37) — `card-37`
- [Profile Stat Strip](https://reui.io/blocks/application/card/card-38) — `card-38`
- [Resource Hub Cards](https://reui.io/blocks/application/card/card-39) — `card-39`
- [Fitness Stats](https://reui.io/blocks/application/card/card-40) — `card-40`
- [Topic Shortcuts](https://reui.io/blocks/application/card/card-41) — `card-41`
- [Customer Profile](https://reui.io/blocks/application/card/card-42) — `card-42`
- [Contributor Portfolio](https://reui.io/blocks/application/card/card-43) — `card-43`

## Application / Dashboard (8)

- [Fulfillment Exceptions](https://reui.io/blocks/application/dashboard/dashboard-1) — `dashboard-1`
- [Module Tracker](https://reui.io/blocks/application/dashboard/dashboard-2) — `dashboard-2`
- [Worklog Timesheet](https://reui.io/blocks/application/dashboard/dashboard-3) — `dashboard-3`
- [Voice Agent Calls](https://reui.io/blocks/application/dashboard/dashboard-4) — `dashboard-4`
- [Edge Security Telemetry](https://reui.io/blocks/application/dashboard/dashboard-5) — `dashboard-5`
- [Workforce Coverage](https://reui.io/blocks/application/dashboard/dashboard-6) — `dashboard-6`
- [Retail Revenue](https://reui.io/blocks/application/dashboard/dashboard-7) — `dashboard-7`
- [Royalty Payouts](https://reui.io/blocks/application/dashboard/dashboard-8) — `dashboard-8`

## Application / Dialog (15)

- [Duration Picker](https://reui.io/blocks/application/dialog/dialog-1) — `dialog-1`
- [Bulk Email Invite](https://reui.io/blocks/application/dialog/dialog-2) — `dialog-2`
- [Cancel Plan Survey](https://reui.io/blocks/application/dialog/dialog-3) — `dialog-3`
- [Launch Checklist](https://reui.io/blocks/application/dialog/dialog-4) — `dialog-4`
- [Template Library](https://reui.io/blocks/application/dialog/dialog-5) — `dialog-5`
- [Connect App Picker](https://reui.io/blocks/application/dialog/dialog-6) — `dialog-6`
- [Support Hub](https://reui.io/blocks/application/dialog/dialog-7) — `dialog-7`
- [Per-Person Invite](https://reui.io/blocks/application/dialog/dialog-8) — `dialog-8`
- [Project With Cover](https://reui.io/blocks/application/dialog/dialog-9) — `dialog-9`
- [Account Settings Modal](https://reui.io/blocks/application/dialog/dialog-10) — `dialog-10`
- [Finance Account Setup](https://reui.io/blocks/application/dialog/dialog-11) — `dialog-11`
- [Quick Create Entry](https://reui.io/blocks/application/dialog/dialog-12) — `dialog-12`
- [Project Templates](https://reui.io/blocks/application/dialog/dialog-13) — `dialog-13`
- [OAuth Consent](https://reui.io/blocks/application/dialog/dialog-14) — `dialog-14`
- [Duplicate Check](https://reui.io/blocks/application/dialog/dialog-16) — `dialog-16`

## Application / Empty State (14)

- [Data Import Start](https://reui.io/blocks/application/empty-state/empty-state-1) — `empty-state-1`
- [No Search Results](https://reui.io/blocks/application/empty-state/empty-state-2) — `empty-state-2`
- [First Project](https://reui.io/blocks/application/empty-state/empty-state-3) — `empty-state-3`
- [Reports Workspace](https://reui.io/blocks/application/empty-state/empty-state-4) — `empty-state-4`
- [Empty Report Brief](https://reui.io/blocks/application/empty-state/empty-state-5) — `empty-state-5`
- [Team Launch Steps](https://reui.io/blocks/application/empty-state/empty-state-6) — `empty-state-6`
- [Invite First Member](https://reui.io/blocks/application/empty-state/empty-state-7) — `empty-state-7`
- [Settings Setup Tabs](https://reui.io/blocks/application/empty-state/empty-state-8) — `empty-state-8`
- [Invite Members Prompt](https://reui.io/blocks/application/empty-state/empty-state-9) — `empty-state-9`
- [Blueprint Library](https://reui.io/blocks/application/empty-state/empty-state-10) — `empty-state-10`
- [Section Add Prompt](https://reui.io/blocks/application/empty-state/empty-state-11) — `empty-state-11`
- [Export Filters](https://reui.io/blocks/application/empty-state/empty-state-12) — `empty-state-12`
- [Cloud Storage Connect](https://reui.io/blocks/application/empty-state/empty-state-13) — `empty-state-13`
- [Enable Organizations](https://reui.io/blocks/application/empty-state/empty-state-14) — `empty-state-14`

## Application / Event Calendar (6)

- [Personal Calendar](https://reui.io/blocks/application/event-calendar/event-calendar-1) — `event-calendar-1`
- [Mini Month Calendar](https://reui.io/blocks/application/event-calendar/event-calendar-2) — `event-calendar-2`
- [Hotel Front Desk](https://reui.io/blocks/application/event-calendar/event-calendar-3) — `event-calendar-3`
- [Shift Roster](https://reui.io/blocks/application/event-calendar/event-calendar-4) — `event-calendar-4`
- [Clinic Chair Board](https://reui.io/blocks/application/event-calendar/event-calendar-5) — `event-calendar-5`
- [Lending Deal Calendar](https://reui.io/blocks/application/event-calendar/event-calendar-6) — `event-calendar-6`

## Application / Flow (4)

- [Automation Builder](https://reui.io/blocks/application/flow/flow-1) — `flow-1`
- [AI Agent Builder](https://reui.io/blocks/application/flow/flow-2) — `flow-2`
- [Pipeline Run Monitor](https://reui.io/blocks/application/flow/flow-3) — `flow-3`
- [Growth Impact Map](https://reui.io/blocks/application/flow/flow-4) — `flow-4`

## Application / Form (12)

- [Business Verification](https://reui.io/blocks/application/form/form-6) — `form-6`
- [Profile Settings](https://reui.io/blocks/application/form/form-1) — `form-1`
- [Checkout Setup](https://reui.io/blocks/application/form/form-2) — `form-2`
- [Invoice Creator](https://reui.io/blocks/application/form/form-3) — `form-3`
- [Auth Method Settings](https://reui.io/blocks/application/form/form-4) — `form-4`
- [Member Profile Admin](https://reui.io/blocks/application/form/form-5) — `form-5`
- [Ticket Properties](https://reui.io/blocks/application/form/form-7) — `form-7`
- [API Keys Manager](https://reui.io/blocks/application/form/form-8) — `form-8`
- [Role Permission Invite](https://reui.io/blocks/application/form/form-9) — `form-9`
- [Customer Onboarding](https://reui.io/blocks/application/form/form-10) — `form-10`
- [Deploy App Setup](https://reui.io/blocks/application/form/form-11) — `form-11`
- [New Product Form](https://reui.io/blocks/application/form/form-12) — `form-12`

## Application / Gantt (4)

- [Project Timeline](https://reui.io/blocks/application/gantt/gantt-1) — `gantt-1`
- [Technician Dispatch](https://reui.io/blocks/application/gantt/gantt-2) — `gantt-2`
- [Agent Playbook](https://reui.io/blocks/application/gantt/gantt-3) — `gantt-3`
- [Resource Capacity](https://reui.io/blocks/application/gantt/gantt-4) — `gantt-4`

## Application / Kanban Board (10)

- [Bug Triage](https://reui.io/blocks/application/kanban-board/kanban-board-1) — `kanban-board-1`
- [Collapsible Columns](https://reui.io/blocks/application/kanban-board/kanban-board-2) — `kanban-board-2`
- [Sales Pipeline](https://reui.io/blocks/application/kanban-board/kanban-board-3) — `kanban-board-3`
- [Feature Roadmap Votes](https://reui.io/blocks/application/kanban-board/kanban-board-4) — `kanban-board-4`
- [Progress Ring Workflow](https://reui.io/blocks/application/kanban-board/kanban-board-5) — `kanban-board-5`
- [Support Escalations](https://reui.io/blocks/application/kanban-board/kanban-board-6) — `kanban-board-6`
- [Renewals Risk](https://reui.io/blocks/application/kanban-board/kanban-board-7) — `kanban-board-7`
- [Release Readiness](https://reui.io/blocks/application/kanban-board/kanban-board-8) — `kanban-board-8`
- [Recruiting Pipeline](https://reui.io/blocks/application/kanban-board/kanban-board-9) — `kanban-board-9`
- [Access Review](https://reui.io/blocks/application/kanban-board/kanban-board-10) — `kanban-board-10`

## Application / List (11)

- [Order KPI List](https://reui.io/blocks/application/list/list-1) — `list-1`
- [Fund Leaderboard](https://reui.io/blocks/application/list/list-2) — `list-2`
- [Capital Inflows](https://reui.io/blocks/application/list/list-3) — `list-3`
- [Crypto Portfolio](https://reui.io/blocks/application/list/list-4) — `list-4`
- [Crypto Activity Feed](https://reui.io/blocks/application/list/list-5) — `list-5`
- [Wallet Transfers](https://reui.io/blocks/application/list/list-6) — `list-6`
- [Spending Feed](https://reui.io/blocks/application/list/list-7) — `list-7`
- [Integrations Directory](https://reui.io/blocks/application/list/list-8) — `list-8`
- [Capability Modules](https://reui.io/blocks/application/list/list-9) — `list-9`
- [Recent Investments](https://reui.io/blocks/application/list/list-10) — `list-10`
- [Top Movers](https://reui.io/blocks/application/list/list-11) — `list-11`

## Application / Navbar (13)

- [Project Workspace](https://reui.io/blocks/application/navbar/navbar-1) — `navbar-1`
- [Team Presence](https://reui.io/blocks/application/navbar/navbar-2) — `navbar-2`
- [Org & Environment Switcher](https://reui.io/blocks/application/navbar/navbar-3) — `navbar-3`
- [Admin Command Search](https://reui.io/blocks/application/navbar/navbar-4) — `navbar-4`
- [Workflow Editor](https://reui.io/blocks/application/navbar/navbar-5) — `navbar-5`
- [Analytics Toolbar](https://reui.io/blocks/application/navbar/navbar-6) — `navbar-6`
- [CMS Publish Bar](https://reui.io/blocks/application/navbar/navbar-7) — `navbar-7`
- [Agent Marketplace](https://reui.io/blocks/application/navbar/navbar-8) — `navbar-8`
- [Repo Branch Picker](https://reui.io/blocks/application/navbar/navbar-9) — `navbar-9`
- [API Developer Portal](https://reui.io/blocks/application/navbar/navbar-10) — `navbar-10`
- [Design System Manager](https://reui.io/blocks/application/navbar/navbar-11) — `navbar-11`
- [Marketing Mega Menu](https://reui.io/blocks/application/navbar/navbar-12) — `navbar-12`
- [Editor Action Bar](https://reui.io/blocks/application/navbar/navbar-13) — `navbar-13`

## Application / Onboarding (9)

- [Live Preview Wizard](https://reui.io/blocks/application/onboarding/onboarding-1) — `onboarding-1`
- [Sidebar Stepper Wizard](https://reui.io/blocks/application/onboarding/onboarding-2) — `onboarding-2`
- [Split-Screen Signup](https://reui.io/blocks/application/onboarding/onboarding-3) — `onboarding-3`
- [Centered Setup Flow](https://reui.io/blocks/application/onboarding/onboarding-4) — `onboarding-4`
- [Onboarding Dialog](https://reui.io/blocks/application/onboarding/onboarding-5) — `onboarding-5`
- [Agent & API Setup](https://reui.io/blocks/application/onboarding/onboarding-6) — `onboarding-6`
- [Screenshot Carousel Setup](https://reui.io/blocks/application/onboarding/onboarding-7) — `onboarding-7`
- [CLI Agent Setup](https://reui.io/blocks/application/onboarding/onboarding-8) — `onboarding-8`
- [Marketing Hero Signup](https://reui.io/blocks/application/onboarding/onboarding-9) — `onboarding-9`

## Application / Profile (10)

- [Account & Team Settings](https://reui.io/blocks/application/profile/profile-1) — `profile-1`
- [Admin Permissions](https://reui.io/blocks/application/profile/profile-2) — `profile-2`
- [Personal Profile](https://reui.io/blocks/application/profile/profile-3) — `profile-3`
- [Mailbox Accounts](https://reui.io/blocks/application/profile/profile-4) — `profile-4`
- [Notification Digest](https://reui.io/blocks/application/profile/profile-5) — `profile-5`
- [Referral Rewards](https://reui.io/blocks/application/profile/profile-6) — `profile-6`
- [Meeting Capture](https://reui.io/blocks/application/profile/profile-7) — `profile-7`
- [Billing Settings](https://reui.io/blocks/application/profile/profile-8) — `profile-8`
- [Account Settings Hub](https://reui.io/blocks/application/profile/profile-9) — `profile-9`
- [Developer API Keys](https://reui.io/blocks/application/profile/profile-10) — `profile-10`

## Application / Rich Text Editor (5)

- [Document Editor](https://reui.io/blocks/application/rich-text-editor/rich-text-editor-1) — `rich-text-editor-1`
- [Wiki Page Editor](https://reui.io/blocks/application/rich-text-editor/rich-text-editor-2) — `rich-text-editor-2`
- [Contract Redlines](https://reui.io/blocks/application/rich-text-editor/rich-text-editor-3) — `rich-text-editor-3`
- [Collaborative Editor](https://reui.io/blocks/application/rich-text-editor/rich-text-editor-4) — `rich-text-editor-4`
- [AI Writing Assistant](https://reui.io/blocks/application/rich-text-editor/rich-text-editor-5) — `rich-text-editor-5`

## Application / Schedule (10)

- [Appointment Planner](https://reui.io/blocks/application/schedule/schedule-1) — `schedule-1`
- [Time Range Picker](https://reui.io/blocks/application/schedule/schedule-2) — `schedule-2`
- [Meeting Scheduler](https://reui.io/blocks/application/schedule/schedule-3) — `schedule-3`
- [Booking Page](https://reui.io/blocks/application/schedule/schedule-4) — `schedule-4`
- [Team Attendance](https://reui.io/blocks/application/schedule/schedule-5) — `schedule-5`
- [Create Schedule](https://reui.io/blocks/application/schedule/schedule-6) — `schedule-6`
- [Webinar RSVP](https://reui.io/blocks/application/schedule/schedule-7) — `schedule-7`
- [Team Agenda](https://reui.io/blocks/application/schedule/schedule-8) — `schedule-8`
- [Session Booking](https://reui.io/blocks/application/schedule/schedule-9) — `schedule-9`
- [Due Date Picker](https://reui.io/blocks/application/schedule/schedule-10) — `schedule-10`

## Application / Settings (16)

- [Import Sources](https://reui.io/blocks/application/settings/settings-1) — `settings-1`
- [Privacy Controls](https://reui.io/blocks/application/settings/settings-2) — `settings-2`
- [General Settings](https://reui.io/blocks/application/settings/settings-3) — `settings-3`
- [App Connections](https://reui.io/blocks/application/settings/settings-4) — `settings-4`
- [Role Capabilities](https://reui.io/blocks/application/settings/settings-5) — `settings-5`
- [Integration Events](https://reui.io/blocks/application/settings/settings-6) — `settings-6`
- [Account Settings](https://reui.io/blocks/application/settings/settings-7) — `settings-7`
- [Webhook Endpoints](https://reui.io/blocks/application/settings/settings-8) — `settings-8`
- [General & Display](https://reui.io/blocks/application/settings/settings-9) — `settings-9`
- [Security Settings](https://reui.io/blocks/application/settings/settings-10) — `settings-10`
- [Notification Channels](https://reui.io/blocks/application/settings/settings-11) — `settings-11`
- [Notification Delivery](https://reui.io/blocks/application/settings/settings-12) — `settings-12`
- [Integrations Gallery](https://reui.io/blocks/application/settings/settings-13) — `settings-13`
- [API Integrations](https://reui.io/blocks/application/settings/settings-14) — `settings-14`
- [Workspace Preferences](https://reui.io/blocks/application/settings/settings-15) — `settings-15`
- [Connected Apps](https://reui.io/blocks/application/settings/settings-16) — `settings-16`

## Application / Sheet (24)

- [Create Project](https://reui.io/blocks/application/sheet/sheet-1) — `sheet-1`
- [Help Center](https://reui.io/blocks/application/sheet/sheet-2) — `sheet-2`
- [Keyboard Shortcuts](https://reui.io/blocks/application/sheet/sheet-3) — `sheet-3`
- [AI Model Chat](https://reui.io/blocks/application/sheet/sheet-4) — `sheet-4`
- [Comment Thread](https://reui.io/blocks/application/sheet/sheet-5) — `sheet-5`
- [View Customizer](https://reui.io/blocks/application/sheet/sheet-6) — `sheet-6`
- [Notifications Feed](https://reui.io/blocks/application/sheet/sheet-7) — `sheet-7`
- [Relay Settings](https://reui.io/blocks/application/sheet/sheet-8) — `sheet-8`
- [Ticket Edit Sheet](https://reui.io/blocks/application/sheet/sheet-9) — `sheet-9`
- [Copilot Chat](https://reui.io/blocks/application/sheet/sheet-10) — `sheet-10`
- [Metric Detail Sheet](https://reui.io/blocks/application/sheet/sheet-11) — `sheet-11`
- [Cron Job Detail](https://reui.io/blocks/application/sheet/sheet-12) — `sheet-12`
- [New Cron Job](https://reui.io/blocks/application/sheet/sheet-13) — `sheet-13`
- [Audit Event Detail](https://reui.io/blocks/application/sheet/sheet-14) — `sheet-14`
- [Canary Rollout](https://reui.io/blocks/application/sheet/sheet-15) — `sheet-15`
- [Failed Deploy](https://reui.io/blocks/application/sheet/sheet-16) — `sheet-16`
- [New Firewall Rule](https://reui.io/blocks/application/sheet/sheet-17) — `sheet-17`
- [Edit Firewall Rule](https://reui.io/blocks/application/sheet/sheet-18) — `sheet-18`
- [Firewall Request](https://reui.io/blocks/application/sheet/sheet-19) — `sheet-19`
- [SLO Error Budget](https://reui.io/blocks/application/sheet/sheet-20) — `sheet-20`
- [New SLO](https://reui.io/blocks/application/sheet/sheet-21) — `sheet-21`
- [Data Connection](https://reui.io/blocks/application/sheet/sheet-22) — `sheet-22`
- [New Connection](https://reui.io/blocks/application/sheet/sheet-23) — `sheet-23`
- [Dataset Preview](https://reui.io/blocks/application/sheet/sheet-24) — `sheet-24`

## Application / Stats (17)

- [Stats Overview](https://reui.io/blocks/application/stats/stats-1) — `stats-1`
- [KPI Scorecard](https://reui.io/blocks/application/stats/stats-2) — `stats-2`
- [Subscription Renewals](https://reui.io/blocks/application/stats/stats-3) — `stats-3`
- [Leads Overview](https://reui.io/blocks/application/stats/stats-4) — `stats-4`
- [Wallet Balance](https://reui.io/blocks/application/stats/stats-5) — `stats-5`
- [Rep Performance](https://reui.io/blocks/application/stats/stats-6) — `stats-6`
- [Sales & Churn Metrics](https://reui.io/blocks/application/stats/stats-7) — `stats-7`
- [Analytics Overview](https://reui.io/blocks/application/stats/stats-8) — `stats-8`
- [Task Progress](https://reui.io/blocks/application/stats/stats-9) — `stats-9`
- [Total Revenue](https://reui.io/blocks/application/stats/stats-10) — `stats-10`
- [API Quota Usage](https://reui.io/blocks/application/stats/stats-11) — `stats-11`
- [Support Metrics](https://reui.io/blocks/application/stats/stats-12) — `stats-12`
- [Compliance Checks](https://reui.io/blocks/application/stats/stats-13) — `stats-13`
- [Adoption Rate](https://reui.io/blocks/application/stats/stats-14) — `stats-14`
- [KPI Callouts](https://reui.io/blocks/application/stats/stats-15) — `stats-15`
- [Portfolio Allocation](https://reui.io/blocks/application/stats/stats-17) — `stats-17`
- [Capacity Usage](https://reui.io/blocks/application/stats/stats-18) — `stats-18`

## Application / Timeline (9)

- [Customer Activation](https://reui.io/blocks/application/timeline/timeline-1) — `timeline-1`
- [Account Rollout](https://reui.io/blocks/application/timeline/timeline-2) — `timeline-2`
- [Finance Activity](https://reui.io/blocks/application/timeline/timeline-3) — `timeline-3`
- [Team Activity Feed](https://reui.io/blocks/application/timeline/timeline-4) — `timeline-4`
- [Release Changelog](https://reui.io/blocks/application/timeline/timeline-5) — `timeline-5`
- [Approval Workflow](https://reui.io/blocks/application/timeline/timeline-6) — `timeline-6`
- [Activity Dropdown](https://reui.io/blocks/application/timeline/timeline-7) — `timeline-7`
- [Team Activity Sheet](https://reui.io/blocks/application/timeline/timeline-8) — `timeline-8`
- [Finance Activity Sheet](https://reui.io/blocks/application/timeline/timeline-9) — `timeline-9`

## Application / Whiteboard (2)

- [Design Review Board](https://reui.io/blocks/application/whiteboard/whiteboard-1) — `whiteboard-1`
- [Sprint Planning Board](https://reui.io/blocks/application/whiteboard/whiteboard-2) — `whiteboard-2`

## Application / Wizard (7)

- [Billing Setup](https://reui.io/blocks/application/wizard/wizard-1) — `wizard-1`
- [Vendor Onboarding](https://reui.io/blocks/application/wizard/wizard-2) — `wizard-2`
- [Send Invoice](https://reui.io/blocks/application/wizard/wizard-3) — `wizard-3`
- [Plan Upgrade](https://reui.io/blocks/application/wizard/wizard-4) — `wizard-4`
- [Team Invitations](https://reui.io/blocks/application/wizard/wizard-5) — `wizard-5`
- [Product Setup Wizard](https://reui.io/blocks/application/wizard/wizard-6) — `wizard-6`
- [Fund Transfer](https://reui.io/blocks/application/wizard/wizard-7) — `wizard-7`

## Data Grid / Base (9)

- [Customer Balances](https://reui.io/blocks/data-grid/base/data-grid-base-1) — `data-grid-base-1`
- [Lead Scoring Contacts](https://reui.io/blocks/data-grid/base/data-grid-base-2) — `data-grid-base-2`
- [Deal Pipeline](https://reui.io/blocks/data-grid/base/data-grid-base-3) — `data-grid-base-3`
- [Weekly Timesheet](https://reui.io/blocks/data-grid/base/data-grid-base-4) — `data-grid-base-4`
- [Support Tickets](https://reui.io/blocks/data-grid/base/data-grid-base-5) — `data-grid-base-5`
- [Team Members](https://reui.io/blocks/data-grid/base/data-grid-base-6) — `data-grid-base-6`
- [Project Modules](https://reui.io/blocks/data-grid/base/data-grid-base-7) — `data-grid-base-7`
- [Cloud Rate Card](https://reui.io/blocks/data-grid/base/data-grid-base-8) — `data-grid-base-8`
- [API Request Logs](https://reui.io/blocks/data-grid/base/data-grid-base-9) — `data-grid-base-9`

## Data Grid / Advanced (30)

- [Ad Campaign Performance](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-1) — `data-grid-advanced-1`
- [Regional Store P&L](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-2) — `data-grid-advanced-2`
- [Campaign Target Review](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-3) — `data-grid-advanced-3`
- [SLO Reliability Index](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-4) — `data-grid-advanced-4`
- [Wholesale Onboarding](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-5) — `data-grid-advanced-5`
- [Stock Mix](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-6) — `data-grid-advanced-6`
- [Fourplex Pro Forma](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-7) — `data-grid-advanced-7`
- [Product KPI Grid](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-8) — `data-grid-advanced-8`
- [Service Visit Planner](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-9) — `data-grid-advanced-9`
- [Technician Capacity](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-10) — `data-grid-advanced-10`
- [Factory Scorecard](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-11) — `data-grid-advanced-11`
- [Freight & Cargo Services](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-12) — `data-grid-advanced-12`
- [HR Scorecard](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-13) — `data-grid-advanced-13`
- [Strategy Scorecard](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-14) — `data-grid-advanced-14`
- [Retail P&L Outlook](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-15) — `data-grid-advanced-15`
- [Store KPI Board](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-16) — `data-grid-advanced-16`
- [Support Scorecard](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-17) — `data-grid-advanced-17`
- [Supplier Quality Board](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-18) — `data-grid-advanced-18`
- [Category Forecast](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-19) — `data-grid-advanced-19`
- [Scale-up Index](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-20) — `data-grid-advanced-20`
- [Sales to Target](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-21) — `data-grid-advanced-21`
- [Job Schedule](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-22) — `data-grid-advanced-22`
- [Prospect Database](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-23) — `data-grid-advanced-23`
- [Category Margin](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-24) — `data-grid-advanced-24`
- [Brand Scorecard](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-25) — `data-grid-advanced-25`
- [Project Budget](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-27) — `data-grid-advanced-27`
- [Invoice Manager](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-28) — `data-grid-advanced-28`
- [Family Budget](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-29) — `data-grid-advanced-29`
- [Inventory Manager](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-30) — `data-grid-advanced-30`
- [Vendor SLA Scorecard](https://reui.io/blocks/data-grid/advanced/data-grid-advanced-31) — `data-grid-advanced-31`

## Data Grid / Columns (5)

- [Access Permissions Matrix](https://reui.io/blocks/data-grid/columns/data-grid-columns-1) — `data-grid-columns-1`
- [Course Catalog](https://reui.io/blocks/data-grid/columns/data-grid-columns-2) — `data-grid-columns-2`
- [Work Queue](https://reui.io/blocks/data-grid/columns/data-grid-columns-3) — `data-grid-columns-3`
- [Member Display Columns](https://reui.io/blocks/data-grid/columns/data-grid-columns-4) — `data-grid-columns-4`
- [Company Attributes](https://reui.io/blocks/data-grid/columns/data-grid-columns-5) — `data-grid-columns-5`

## Data Grid / Drag & Drop (4)

- [Sprint Backlog](https://reui.io/blocks/data-grid/drag-drop/data-grid-drag-drop-1) — `data-grid-drag-drop-1`
- [Routing Rules](https://reui.io/blocks/data-grid/drag-drop/data-grid-drag-drop-2) — `data-grid-drag-drop-2`
- [Dispatch Layout Presets](https://reui.io/blocks/data-grid/drag-drop/data-grid-drag-drop-3) — `data-grid-drag-drop-3`
- [Shared Drive Folders](https://reui.io/blocks/data-grid/drag-drop/data-grid-drag-drop-4) — `data-grid-drag-drop-4`

## Data Grid / Editing (6)

- [Label Manager](https://reui.io/blocks/data-grid/editing/data-grid-editing-1) — `data-grid-editing-1`
- [Product Inventory](https://reui.io/blocks/data-grid/editing/data-grid-editing-2) — `data-grid-editing-2`
- [Project Intake](https://reui.io/blocks/data-grid/editing/data-grid-editing-3) — `data-grid-editing-3`
- [Pricing Plan Editor](https://reui.io/blocks/data-grid/editing/data-grid-editing-4) — `data-grid-editing-4`
- [Task Spreadsheet](https://reui.io/blocks/data-grid/editing/data-grid-editing-5) — `data-grid-editing-5`
- [Stock Reorder Plan](https://reui.io/blocks/data-grid/editing/data-grid-editing-6) — `data-grid-editing-6`

## Data Grid / Expansion (3)

- [Sub-Task Tracker](https://reui.io/blocks/data-grid/expansion/data-grid-expansion-1) — `data-grid-expansion-1`
- [Cash Flow Waterfall](https://reui.io/blocks/data-grid/expansion/data-grid-expansion-2) — `data-grid-expansion-2`
- [Release Approvals](https://reui.io/blocks/data-grid/expansion/data-grid-expansion-3) — `data-grid-expansion-3`

## Data Grid / Filtering (4)

- [Billing Transactions](https://reui.io/blocks/data-grid/filtering/data-grid-filtering-1) — `data-grid-filtering-1`
- [Automation Library](https://reui.io/blocks/data-grid/filtering/data-grid-filtering-2) — `data-grid-filtering-2`
- [Renewal Reassignment](https://reui.io/blocks/data-grid/filtering/data-grid-filtering-3) — `data-grid-filtering-3`
- [At-Risk Renewals](https://reui.io/blocks/data-grid/filtering/data-grid-filtering-4) — `data-grid-filtering-4`

## Data Grid / Grouping (7)

- [Roadmap by Stage](https://reui.io/blocks/data-grid/grouping/data-grid-grouping-1) — `data-grid-grouping-1`
- [Revenue by Region](https://reui.io/blocks/data-grid/grouping/data-grid-grouping-2) — `data-grid-grouping-2`
- [Patient Access Cohorts](https://reui.io/blocks/data-grid/grouping/data-grid-grouping-3) — `data-grid-grouping-3`
- [Bill of Materials](https://reui.io/blocks/data-grid/grouping/data-grid-grouping-4) — `data-grid-grouping-4`
- [Reporting Hierarchy](https://reui.io/blocks/data-grid/grouping/data-grid-grouping-5) — `data-grid-grouping-5`
- [Editorial Pipeline](https://reui.io/blocks/data-grid/grouping/data-grid-grouping-6) — `data-grid-grouping-6`
- [Studio Delivery Board](https://reui.io/blocks/data-grid/grouping/data-grid-grouping-7) — `data-grid-grouping-7`

## Data Grid / Virtualization (2)

- [Card Payments Ledger](https://reui.io/blocks/data-grid/virtualization/data-grid-virtualization-1) — `data-grid-virtualization-1`
- [Shipment Exceptions](https://reui.io/blocks/data-grid/virtualization/data-grid-virtualization-2) — `data-grid-virtualization-2`

## Charts / Area Chart (4)

- [Generation Mix](https://reui.io/blocks/chart/area-chart/chart-16) — `chart-16`
- [Campaign Impressions](https://reui.io/blocks/chart/area-chart/chart-17) — `chart-17`
- [Orders Overview](https://reui.io/blocks/chart/area-chart/chart-18) — `chart-18`
- [Inbound Leads](https://reui.io/blocks/chart/area-chart/chart-52) — `chart-52`

## Charts / Bar Chart (12)

- [Yearly Fund Inflows](https://reui.io/blocks/chart/bar-chart/chart-9) — `chart-9`
- [Training Volume](https://reui.io/blocks/chart/bar-chart/chart-10) — `chart-10`
- [Inventory Velocity](https://reui.io/blocks/chart/bar-chart/chart-29) — `chart-29`
- [Transit vs Target](https://reui.io/blocks/chart/bar-chart/chart-30) — `chart-30`
- [Cron Runner Load](https://reui.io/blocks/chart/bar-chart/chart-32) — `chart-32`
- [Cron Run Durations](https://reui.io/blocks/chart/bar-chart/chart-33) — `chart-33`
- [Audit Log Volume](https://reui.io/blocks/chart/bar-chart/chart-35) — `chart-35`
- [Firewall Traffic](https://reui.io/blocks/chart/bar-chart/chart-40) — `chart-40`
- [Error Budget Burn](https://reui.io/blocks/chart/bar-chart/chart-42) — `chart-42`
- [SLO Burn Rate](https://reui.io/blocks/chart/bar-chart/chart-43) — `chart-43`
- [Data Sync Activity](https://reui.io/blocks/chart/bar-chart/chart-45) — `chart-45`
- [Sync Run History](https://reui.io/blocks/chart/bar-chart/chart-47) — `chart-47`

## Charts / Composed Chart (6)

- [Liquidity Flows](https://reui.io/blocks/chart/composed-chart/chart-19) — `chart-19`
- [Sales vs Goal](https://reui.io/blocks/chart/composed-chart/chart-20) — `chart-20`
- [Cashflow Trend](https://reui.io/blocks/chart/composed-chart/chart-21) — `chart-21`
- [Operating Margin](https://reui.io/blocks/chart/composed-chart/chart-36) — `chart-36`
- [Canary Rollback](https://reui.io/blocks/chart/composed-chart/chart-37) — `chart-37`
- [Revenue Map](https://reui.io/blocks/chart/composed-chart/chart-56) — `chart-56`

## Charts / Line Chart (6)

- [Balance Tracker](https://reui.io/blocks/chart/line-chart/chart-4) — `chart-4`
- [Metric Switcher](https://reui.io/blocks/chart/line-chart/chart-6) — `chart-6`
- [Revenue Trend](https://reui.io/blocks/chart/line-chart/chart-22) — `chart-22`
- [Social Engagement](https://reui.io/blocks/chart/line-chart/chart-23) — `chart-23`
- [Sales vs Traffic](https://reui.io/blocks/chart/line-chart/chart-24) — `chart-24`
- [Floor Monitor](https://reui.io/blocks/chart/line-chart/chart-26) — `chart-26`

## Charts / Pie Chart (3)

- [Inflows by Source](https://reui.io/blocks/chart/pie-chart/chart-13) — `chart-13`
- [Browser Usage](https://reui.io/blocks/chart/pie-chart/chart-27) — `chart-27`
- [Cloud Spend](https://reui.io/blocks/chart/pie-chart/chart-54) — `chart-54`

## Charts / Radial Chart (3)

- [Error Budgets](https://reui.io/blocks/chart/radial-chart/chart-7) — `chart-7`
- [API Health](https://reui.io/blocks/chart/radial-chart/chart-8) — `chart-8`
- [Inflows Gauge](https://reui.io/blocks/chart/radial-chart/chart-12) — `chart-12`

## Charts / Sankey Chart (3)

- [Revenue Flow](https://reui.io/blocks/chart/sankey-chart/chart-48) — `chart-48`
- [Trial Journey](https://reui.io/blocks/chart/sankey-chart/chart-49) — `chart-49`
- [Pipeline Leakage](https://reui.io/blocks/chart/sankey-chart/chart-53) — `chart-53`

## Charts / Slope Chart (2)

- [Error Budget Runway](https://reui.io/blocks/chart/slope-chart/chart-50) — `chart-50`
- [Retention Crossover](https://reui.io/blocks/chart/slope-chart/chart-51) — `chart-51`

## Charts / Sparkline (11)

- [Inventory Health](https://reui.io/blocks/chart/sparkline/chart-1) — `chart-1`
- [KPI Strip](https://reui.io/blocks/chart/sparkline/chart-2) — `chart-2`
- [Wallet Balances](https://reui.io/blocks/chart/sparkline/chart-3) — `chart-3`
- [Wealth Overview](https://reui.io/blocks/chart/sparkline/chart-5) — `chart-5`
- [Distance Tracker](https://reui.io/blocks/chart/sparkline/chart-11) — `chart-11`
- [KPI Trend Cards](https://reui.io/blocks/chart/sparkline/chart-15) — `chart-15`
- [Order Metrics](https://reui.io/blocks/chart/sparkline/chart-25) — `chart-25`
- [Cron Job Health](https://reui.io/blocks/chart/sparkline/chart-31) — `chart-31`
- [SLO Fleet Health](https://reui.io/blocks/chart/sparkline/chart-41) — `chart-41`
- [SLO Budgets](https://reui.io/blocks/chart/sparkline/chart-44) — `chart-44`
- [Connection Health](https://reui.io/blocks/chart/sparkline/chart-46) — `chart-46`

## Charts / Status Tracker (4)

- [Cron Run History](https://reui.io/blocks/chart/status-tracker/chart-34) — `chart-34`
- [Release Lanes](https://reui.io/blocks/chart/status-tracker/chart-38) — `chart-38`
- [Deploy History](https://reui.io/blocks/chart/status-tracker/chart-39) — `chart-39`
- [Working Agreements](https://reui.io/blocks/chart/status-tracker/chart-55) — `chart-55`

## AI & Agents / AI Chat (13)

- [Copilot Shell](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-1) — `ai-chat-1`
- [Docked Assistant](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-2) — `ai-chat-2`
- [Prompt Starter Welcome](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-3) — `ai-chat-3`
- [Quote Reply Sidebar](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-4) — `ai-chat-4`
- [Connected Apps Chat](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-5) — `ai-chat-5`
- [Agentic Task Panel](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-6) — `ai-chat-6`
- [Model Comparison](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-7) — `ai-chat-7`
- [Voice Assistant Panel](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-8) — `ai-chat-8`
- [Branching Thread](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-9) — `ai-chat-9`
- [Structured Answers](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-10) — `ai-chat-10`
- [Answer Receipts](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-11) — `ai-chat-11`
- [Docs Support Assistant](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-12) — `ai-chat-12`
- [Corner Chat Popup](https://reui.io/blocks/ai-agents/ai-chat/ai-chat-13) — `ai-chat-13`

## AI & Agents / Agent Activity (5)

- [Approval Run Console](https://reui.io/blocks/ai-agents/agent-activity/agent-activity-1) — `agent-activity-1`
- [Live Run Feed](https://reui.io/blocks/ai-agents/agent-activity/agent-activity-2) — `agent-activity-2`
- [Research Timeline](https://reui.io/blocks/ai-agents/agent-activity/agent-activity-3) — `agent-activity-3`
- [MCP Call Audit](https://reui.io/blocks/ai-agents/agent-activity/agent-activity-4) — `agent-activity-4`
- [Run Outcome Report](https://reui.io/blocks/ai-agents/agent-activity/agent-activity-5) — `agent-activity-5`

## AI & Agents / AI Usage (4)

- [Usage Planner](https://reui.io/blocks/ai-agents/ai-usage/ai-usage-1) — `ai-usage-1`
- [Spend Map](https://reui.io/blocks/ai-agents/ai-usage/ai-usage-2) — `ai-usage-2`
- [Edge Nodes](https://reui.io/blocks/ai-agents/ai-usage/ai-usage-3) — `ai-usage-3`
- [Local Models](https://reui.io/blocks/ai-agents/ai-usage/ai-usage-4) — `ai-usage-4`

## Solutions / Dev Ops (7)

- [Cron Jobs](https://reui.io/blocks/solutions/dev-ops/solution-dev-ops-1) — `solution-dev-ops-1`
- [Infra Audit Log](https://reui.io/blocks/solutions/dev-ops/solution-dev-ops-2) — `solution-dev-ops-2`
- [Deployments](https://reui.io/blocks/solutions/dev-ops/solution-dev-ops-3) — `solution-dev-ops-3`
- [Firewall Rules](https://reui.io/blocks/solutions/dev-ops/solution-dev-ops-4) — `solution-dev-ops-4`
- [SLO Error Budgets](https://reui.io/blocks/solutions/dev-ops/solution-dev-ops-5) — `solution-dev-ops-5`
- [Data Connections](https://reui.io/blocks/solutions/dev-ops/solution-dev-ops-6) — `solution-dev-ops-6`
- [Deploy Board](https://reui.io/blocks/solutions/dev-ops/solution-dev-ops-7) — `solution-dev-ops-7`; retained legacy entry, absent from the dated 2026-10-28 listing

## Solutions / AI Ops (9)

- [AI Ops Dashboard](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-1) — `solution-ai-ops-1`
- [Provider Connections](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-2) — `solution-ai-ops-2`
- [Prompt Review Queue](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-3) — `solution-ai-ops-3`
- [Prompt Editor](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-4) — `solution-ai-ops-4`
- [Model Routing Policy](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-5) — `solution-ai-ops-5`
- [AI Feature Flags](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-6) — `solution-ai-ops-6`
- [Safety Policy Builder](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-7) — `solution-ai-ops-7`
- [Token Spend Ledger](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-8) — `solution-ai-ops-8`
- [Spend vs Budget](https://reui.io/blocks/solutions/ai-ops/solution-ai-ops-9) — `solution-ai-ops-9`

## Solutions / CRM (9)

- [Pipeline Dashboard](https://reui.io/blocks/solutions/crm/solution-crm-1) — `solution-crm-1`
- [Deal Board](https://reui.io/blocks/solutions/crm/solution-crm-2) — `solution-crm-2`
- [Contacts Directory](https://reui.io/blocks/solutions/crm/solution-crm-3) — `solution-crm-3`
- [Deal Sheet](https://reui.io/blocks/solutions/crm/solution-crm-4) — `solution-crm-4`
- [Activity Timeline](https://reui.io/blocks/solutions/crm/solution-crm-5) — `solution-crm-5`
- [CSV Import](https://reui.io/blocks/solutions/crm/solution-crm-6) — `solution-crm-6`
- [Pipeline Workspace](https://reui.io/blocks/solutions/crm/solution-crm-7) — `solution-crm-7`
- [Forecast Call](https://reui.io/blocks/solutions/crm/solution-crm-8) — `solution-crm-8`
- [Deal Desk](https://reui.io/blocks/solutions/crm/solution-crm-9) — `solution-crm-9`

## Solutions / Agents (10)

- [Agent Fleet Overview](https://reui.io/blocks/solutions/agents/solution-agents-1) — `solution-agents-1`
- [Agent Run Queue](https://reui.io/blocks/solutions/agents/solution-agents-2) — `solution-agents-2`
- [Run Step Trace](https://reui.io/blocks/solutions/agents/solution-agents-3) — `solution-agents-3`
- [Tool Access Matrix](https://reui.io/blocks/solutions/agents/solution-agents-4) — `solution-agents-4`
- [Action Approval Inbox](https://reui.io/blocks/solutions/agents/solution-agents-5) — `solution-agents-5`
- [Playbook Builder](https://reui.io/blocks/solutions/agents/solution-agents-6) — `solution-agents-6`
- [Failed Run Triage](https://reui.io/blocks/solutions/agents/solution-agents-7) — `solution-agents-7`
- [Agent Eval Report](https://reui.io/blocks/solutions/agents/solution-agents-8) — `solution-agents-8`
- [Agent Memory](https://reui.io/blocks/solutions/agents/solution-agents-9) — `solution-agents-9`
- [Agent Run Settings](https://reui.io/blocks/solutions/agents/solution-agents-10) — `solution-agents-10`

## Solutions / Analytics (9)

- [Product Signals](https://reui.io/blocks/solutions/analytics/solution-analytics-1) — `solution-analytics-1`
- [Feature Adoption Report](https://reui.io/blocks/solutions/analytics/solution-analytics-2) — `solution-analytics-2`
- [Activation Funnel](https://reui.io/blocks/solutions/analytics/solution-analytics-3) — `solution-analytics-3`
- [Cohort Retention](https://reui.io/blocks/solutions/analytics/solution-analytics-4) — `solution-analytics-4`
- [Event Catalog](https://reui.io/blocks/solutions/analytics/solution-analytics-5) — `solution-analytics-5`
- [Segment Validation](https://reui.io/blocks/solutions/analytics/solution-analytics-6) — `solution-analytics-6`
- [Experiment Report](https://reui.io/blocks/solutions/analytics/solution-analytics-7) — `solution-analytics-7`
- [Metric Deep Dive](https://reui.io/blocks/solutions/analytics/solution-analytics-8) — `solution-analytics-8`
- [Alert Rules](https://reui.io/blocks/solutions/analytics/solution-analytics-9) — `solution-analytics-9`

## Solutions / Billing (10)

- [Invoice Ledger](https://reui.io/blocks/solutions/billing/solution-billing-1) — `solution-billing-1`
- [Plan Catalog](https://reui.io/blocks/solutions/billing/solution-billing-2) — `solution-billing-2`
- [Subscription Lifecycle](https://reui.io/blocks/solutions/billing/solution-billing-3) — `solution-billing-3`
- [Billing Account Detail](https://reui.io/blocks/solutions/billing/solution-billing-4) — `solution-billing-4`
- [Invoice Builder](https://reui.io/blocks/solutions/billing/solution-billing-5) — `solution-billing-5`
- [Dunning Queue](https://reui.io/blocks/solutions/billing/solution-billing-6) — `solution-billing-6`
- [Usage Event Ledger](https://reui.io/blocks/solutions/billing/solution-billing-7) — `solution-billing-7`
- [Plan Change](https://reui.io/blocks/solutions/billing/solution-billing-8) — `solution-billing-8`
- [Coupon Manager](https://reui.io/blocks/solutions/billing/solution-billing-9) — `solution-billing-9`
- [Tenant Billing](https://reui.io/blocks/solutions/billing/solution-billing-10) — `solution-billing-10`

## Solutions / Bookings (4)

- [Salon Front Desk](https://reui.io/blocks/solutions/bookings/solution-bookings-1) — `solution-bookings-1`
- [Appointment Calendar](https://reui.io/blocks/solutions/bookings/solution-bookings-2) — `solution-bookings-2`
- [Appointment Detail](https://reui.io/blocks/solutions/bookings/solution-bookings-3) — `solution-bookings-3`
- [Room Board](https://reui.io/blocks/solutions/bookings/solution-bookings-4) — `solution-bookings-4`

## Solutions / Files (1)

- [Drive Explorer](https://reui.io/blocks/solutions/files/solution-files-1) — `solution-files-1`

## Solutions / Inventory (11)

- [Inventory Dashboard](https://reui.io/blocks/solutions/inventory/solution-inventory-1) — `solution-inventory-1`
- [Stock Ledger](https://reui.io/blocks/solutions/inventory/solution-inventory-2) — `solution-inventory-2`
- [Stock Reorder](https://reui.io/blocks/solutions/inventory/solution-inventory-3) — `solution-inventory-3`
- [PO Receiving](https://reui.io/blocks/solutions/inventory/solution-inventory-4) — `solution-inventory-4`
- [Shop Activity](https://reui.io/blocks/solutions/inventory/solution-inventory-5) — `solution-inventory-5`
- [Stock Health](https://reui.io/blocks/solutions/inventory/solution-inventory-6) — `solution-inventory-6`
- [Product Stock Planner](https://reui.io/blocks/solutions/inventory/solution-inventory-7) — `solution-inventory-7`
- [Reorder Rules](https://reui.io/blocks/solutions/inventory/solution-inventory-8) — `solution-inventory-8`
- [Shipment Tracking](https://reui.io/blocks/solutions/inventory/solution-inventory-9) — `solution-inventory-9`
- [Shipping Label](https://reui.io/blocks/solutions/inventory/solution-inventory-10) — `solution-inventory-10`
- [Order Details](https://reui.io/blocks/solutions/inventory/solution-inventory-11) — `solution-inventory-11`

## Solutions / Travel (2)

- [Travel Operator Home](https://reui.io/blocks/solutions/travel/solution-travel-1) — `solution-travel-1`
- [Itinerary Builder](https://reui.io/blocks/solutions/travel/solution-travel-2) — `solution-travel-2`

## Solutions / Users (8)

- [Member Directory](https://reui.io/blocks/solutions/users/solution-users-1) — `solution-users-1`
- [Member Detail](https://reui.io/blocks/solutions/users/solution-users-2) — `solution-users-2`
- [Permission Matrix](https://reui.io/blocks/solutions/users/solution-users-3) — `solution-users-3`
- [Invitations](https://reui.io/blocks/solutions/users/solution-users-4) — `solution-users-4`
- [Access Requests](https://reui.io/blocks/solutions/users/solution-users-5) — `solution-users-5`
- [Access Audit Log](https://reui.io/blocks/solutions/users/solution-users-6) — `solution-users-6`
- [SSO & SCIM](https://reui.io/blocks/solutions/users/solution-users-7) — `solution-users-7`
- [Team Access](https://reui.io/blocks/solutions/users/solution-users-8) — `solution-users-8`

## Solutions / Digital Twin (2)

- [Stadium Seats](https://reui.io/blocks/solutions/digital-twin/solution-digital-twin-1) — `solution-digital-twin-1`
- [Kart Live Timing](https://reui.io/blocks/solutions/digital-twin/solution-digital-twin-2) — `solution-digital-twin-2`

## Solutions / Map (1)

- [Dispatch Map](https://reui.io/blocks/solutions/map/solution-map-1) — `solution-map-1`

## eCommerce / Category Card (6)

- [Category Browse Grid](https://reui.io/blocks/ecommerce/category-card/category-card-1) — `category-card-1`
- [Filterable Collections](https://reui.io/blocks/ecommerce/category-card/category-card-2) — `category-card-2`
- [Category Carousel](https://reui.io/blocks/ecommerce/category-card/category-card-3) — `category-card-3`
- [Featured Department](https://reui.io/blocks/ecommerce/category-card/category-card-4) — `category-card-4`
- [Collection Guides](https://reui.io/blocks/ecommerce/category-card/category-card-5) — `category-card-5`
- [Seasonal Categories](https://reui.io/blocks/ecommerce/category-card/category-card-6) — `category-card-6`

## eCommerce / Checkout (7)

- [Sign-In Checkout](https://reui.io/blocks/ecommerce/checkout/checkout-1) — `checkout-1`
- [Trust Strip Checkout](https://reui.io/blocks/ecommerce/checkout/checkout-2) — `checkout-2`
- [AI Credit Checkout](https://reui.io/blocks/ecommerce/checkout/checkout-3) — `checkout-3`
- [Express Checkout](https://reui.io/blocks/ecommerce/checkout/checkout-4) — `checkout-4`
- [Order Review Checkout](https://reui.io/blocks/ecommerce/checkout/checkout-5) — `checkout-5`
- [One-Page Checkout](https://reui.io/blocks/ecommerce/checkout/checkout-6) — `checkout-6`
- [Social Sign-In Checkout](https://reui.io/blocks/ecommerce/checkout/checkout-7) — `checkout-7`

## eCommerce / Comparison (6)

- [Spec Comparison Table](https://reui.io/blocks/ecommerce/comparison/comparison-1) — `comparison-1`
- [Two-Product Compare](https://reui.io/blocks/ecommerce/comparison/comparison-2) — `comparison-2`
- [Buying Guide Picks](https://reui.io/blocks/ecommerce/comparison/comparison-3) — `comparison-3`
- [Ranked Scorecards](https://reui.io/blocks/ecommerce/comparison/comparison-4) — `comparison-4`
- [Alternatives Switcher](https://reui.io/blocks/ecommerce/comparison/comparison-5) — `comparison-5`
- [Compare Builder](https://reui.io/blocks/ecommerce/comparison/comparison-6) — `comparison-6`

## eCommerce / Coupon (6)

- [Promo Code Hero](https://reui.io/blocks/ecommerce/coupon/coupon-1) — `coupon-1`
- [Filterable Coupons](https://reui.io/blocks/ecommerce/coupon/coupon-2) — `coupon-2`
- [Member Early Access](https://reui.io/blocks/ecommerce/coupon/coupon-3) — `coupon-3`
- [Offer Terms Card](https://reui.io/blocks/ecommerce/coupon/coupon-4) — `coupon-4`
- [Free Shipping Bar](https://reui.io/blocks/ecommerce/coupon/coupon-5) — `coupon-5`
- [Flash Sale Bar](https://reui.io/blocks/ecommerce/coupon/coupon-6) — `coupon-6`

## eCommerce / Filter Sidebar (7)

- [Core Facets Filter](https://reui.io/blocks/ecommerce/filter-sidebar/filter-sidebar-1) — `filter-sidebar-1`
- [Apply Bar Filters](https://reui.io/blocks/ecommerce/filter-sidebar/filter-sidebar-2) — `filter-sidebar-2`
- [Department Facet Filter](https://reui.io/blocks/ecommerce/filter-sidebar/filter-sidebar-3) — `filter-sidebar-3`
- [Full Facet Panel](https://reui.io/blocks/ecommerce/filter-sidebar/filter-sidebar-4) — `filter-sidebar-4`
- [Slide-Out Filters](https://reui.io/blocks/ecommerce/filter-sidebar/filter-sidebar-5) — `filter-sidebar-5`
- [Accordion Filters](https://reui.io/blocks/ecommerce/filter-sidebar/filter-sidebar-6) — `filter-sidebar-6`
- [Multi-Open Filters](https://reui.io/blocks/ecommerce/filter-sidebar/filter-sidebar-7) — `filter-sidebar-7`

## eCommerce / Product Card (10)

- [Apparel Wishlist Grid](https://reui.io/blocks/ecommerce/product-card/product-card-1) — `product-card-1`
- [Colorway Catalog](https://reui.io/blocks/ecommerce/product-card/product-card-2) — `product-card-2`
- [Quick Buy Card](https://reui.io/blocks/ecommerce/product-card/product-card-3) — `product-card-3`
- [Related Products](https://reui.io/blocks/ecommerce/product-card/product-card-4) — `product-card-4`
- [Featured Product](https://reui.io/blocks/ecommerce/product-card/product-card-5) — `product-card-5`
- [Masonry Gallery](https://reui.io/blocks/ecommerce/product-card/product-card-6) — `product-card-6`
- [New Arrivals Carousel](https://reui.io/blocks/ecommerce/product-card/product-card-7) — `product-card-7`
- [Rated Product Grid](https://reui.io/blocks/ecommerce/product-card/product-card-8) — `product-card-8`
- [Four-Column Catalog](https://reui.io/blocks/ecommerce/product-card/product-card-9) — `product-card-9`
- [Fashion Lookbook Grid](https://reui.io/blocks/ecommerce/product-card/product-card-10) — `product-card-10`

## eCommerce / Product Detail (6)

- [Size Picker Detail](https://reui.io/blocks/ecommerce/product-detail/product-detail-1) — `product-detail-1`
- [Story Product Page](https://reui.io/blocks/ecommerce/product-detail/product-detail-2) — `product-detail-2`
- [Spec Table Detail](https://reui.io/blocks/ecommerce/product-detail/product-detail-3) — `product-detail-3`
- [Ebook Detail Page](https://reui.io/blocks/ecommerce/product-detail/product-detail-4) — `product-detail-4`
- [Compact Buy Box](https://reui.io/blocks/ecommerce/product-detail/product-detail-5) — `product-detail-5`
- [Single-Column Detail](https://reui.io/blocks/ecommerce/product-detail/product-detail-6) — `product-detail-6`

## eCommerce / Product Grid (6)

- [Swatch Swap Grid](https://reui.io/blocks/ecommerce/product-grid/product-grid-1) — `product-grid-1`
- [Stacked Panel Grid](https://reui.io/blocks/ecommerce/product-grid/product-grid-2) — `product-grid-2`
- [Add-to-Cart Grid](https://reui.io/blocks/ecommerce/product-grid/product-grid-3) — `product-grid-3`
- [Numbered Story Grid](https://reui.io/blocks/ecommerce/product-grid/product-grid-4) — `product-grid-4`
- [Quick Size Grid](https://reui.io/blocks/ecommerce/product-grid/product-grid-5) — `product-grid-5`
- [Shop-the-Look Grid](https://reui.io/blocks/ecommerce/product-grid/product-grid-6) — `product-grid-6`

## eCommerce / Receipt (6)

- [Order Confirmation](https://reui.io/blocks/ecommerce/receipt/receipt-1) — `receipt-1`
- [Order Tracking Timeline](https://reui.io/blocks/ecommerce/receipt/receipt-2) — `receipt-2`
- [Till Slip Receipt](https://reui.io/blocks/ecommerce/receipt/receipt-3) — `receipt-3`
- [Delivered Order Receipt](https://reui.io/blocks/ecommerce/receipt/receipt-4) — `receipt-4`
- [Statement Receipt](https://reui.io/blocks/ecommerce/receipt/receipt-5) — `receipt-5`
- [Post-Purchase Actions](https://reui.io/blocks/ecommerce/receipt/receipt-6) — `receipt-6`

## eCommerce / Review (6)

- [Avatar Review Carousel](https://reui.io/blocks/ecommerce/review/review-1) — `review-1`
- [Topic Filter Reviews](https://reui.io/blocks/ecommerce/review/review-2) — `review-2`
- [Rating Summary Reviews](https://reui.io/blocks/ecommerce/review/review-3) — `review-3`
- [Pull-Quote Reviews](https://reui.io/blocks/ecommerce/review/review-4) — `review-4`
- [Testimonial Carousel](https://reui.io/blocks/ecommerce/review/review-5) — `review-5`
- [Star-Led Reviews](https://reui.io/blocks/ecommerce/review/review-6) — `review-6`

## eCommerce / Shopping Cart (7)

- [Save-for-Later Cart](https://reui.io/blocks/ecommerce/shopping-cart/shopping-cart-1) — `shopping-cart-1`
- [Delivery Summary Cart](https://reui.io/blocks/ecommerce/shopping-cart/shopping-cart-2) — `shopping-cart-2`
- [Data Table Cart](https://reui.io/blocks/ecommerce/shopping-cart/shopping-cart-3) — `shopping-cart-3`
- [Pickup Option Cart](https://reui.io/blocks/ecommerce/shopping-cart/shopping-cart-4) — `shopping-cart-4`
- [Payment Method Cart](https://reui.io/blocks/ecommerce/shopping-cart/shopping-cart-5) — `shopping-cart-5`
- [Cart Dropdown](https://reui.io/blocks/ecommerce/shopping-cart/shopping-cart-6) — `shopping-cart-6`
- [Add-to-Cart Drawer](https://reui.io/blocks/ecommerce/shopping-cart/shopping-cart-7) — `shopping-cart-7`

## eCommerce / Wishlist (6)

- [Bulk Action Wishlist](https://reui.io/blocks/ecommerce/wishlist/wishlist-1) — `wishlist-1`
- [Restock Alert Wishlist](https://reui.io/blocks/ecommerce/wishlist/wishlist-2) — `wishlist-2`
- [Move-to-Cart Wishlist](https://reui.io/blocks/ecommerce/wishlist/wishlist-3) — `wishlist-3`
- [Wishlist Boards](https://reui.io/blocks/ecommerce/wishlist/wishlist-4) — `wishlist-4`
- [Priority Wishlist](https://reui.io/blocks/ecommerce/wishlist/wishlist-5) — `wishlist-5`
- [Collection Rail Wishlist](https://reui.io/blocks/ecommerce/wishlist/wishlist-6) — `wishlist-6`

## eCommerce / Shop Hero (8)

- [Live Cart Hero](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-1) — `shop-hero-1`
- [Bento Shop Hero](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-2) — `shop-hero-2`
- [Countdown Deal Hero](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-3) — `shop-hero-3`
- [Category Shop Hero](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-4) — `shop-hero-4`
- [Dual Collection Hero](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-5) — `shop-hero-5`
- [Seasonal Lookbook Hero](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-6) — `shop-hero-6`
- [Collection Switcher](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-7) — `shop-hero-7`
- [Collection Quilt](https://reui.io/blocks/ecommerce/shop-hero/shop-hero-8) — `shop-hero-8`

## Marketing / Blog (6)

- [Blog Index Grid](https://reui.io/blocks/marketing/blog/blog-1) — `blog-1`
- [Cover Story Cards](https://reui.io/blocks/marketing/blog/blog-2) — `blog-2`
- [Article Slider](https://reui.io/blocks/marketing/blog/blog-3) — `blog-3`
- [News & Insights](https://reui.io/blocks/marketing/blog/blog-4) — `blog-4`
- [Article Detail](https://reui.io/blocks/marketing/blog/blog-5) — `blog-5`
- [Read Next Post](https://reui.io/blocks/marketing/blog/blog-6) — `blog-6`

## Marketing / Compare (3)

- [Old vs New](https://reui.io/blocks/marketing/compare/compare-1) — `compare-1`
- [Feature Matrix](https://reui.io/blocks/marketing/compare/compare-2) — `compare-2`
- [Tool vs Manual](https://reui.io/blocks/marketing/compare/compare-3) — `compare-3`

## Marketing / Contact (6)

- [Single Email Contact](https://reui.io/blocks/marketing/contact/contact-1) — `contact-1`
- [Project Brief Form](https://reui.io/blocks/marketing/contact/contact-2) — `contact-2`
- [Topic Contact Form](https://reui.io/blocks/marketing/contact/contact-3) — `contact-3`
- [Global Offices](https://reui.io/blocks/marketing/contact/contact-4) — `contact-4`
- [Project Inquiry](https://reui.io/blocks/marketing/contact/contact-5) — `contact-5`
- [Support Channels](https://reui.io/blocks/marketing/contact/contact-6) — `contact-6`

## Marketing / CTA (17)

- [Newsletter CTA](https://reui.io/blocks/marketing/cta/cta-1) — `cta-1`
- [Feature Strip CTA](https://reui.io/blocks/marketing/cta/cta-2) — `cta-2`
- [Work Email CTA](https://reui.io/blocks/marketing/cta/cta-3) — `cta-3`
- [Proof Grid CTA](https://reui.io/blocks/marketing/cta/cta-4) — `cta-4`
- [Headline Only CTA](https://reui.io/blocks/marketing/cta/cta-5) — `cta-5`
- [Final Conversion CTA](https://reui.io/blocks/marketing/cta/cta-6) — `cta-6`
- [Agency Booking CTA](https://reui.io/blocks/marketing/cta/cta-7) — `cta-7`
- [Footer Docs CTA](https://reui.io/blocks/marketing/cta/cta-8) — `cta-8`
- [Space Launch CTA](https://reui.io/blocks/marketing/cta/cta-9) — `cta-9`
- [Tool Handoff CTA](https://reui.io/blocks/marketing/cta/cta-10) — `cta-10`
- [Customer Logos CTA](https://reui.io/blocks/marketing/cta/cta-11) — `cta-11`
- [Proof Points CTA](https://reui.io/blocks/marketing/cta/cta-12) — `cta-12`
- [MCP Integrations CTA](https://reui.io/blocks/marketing/cta/cta-13) — `cta-13`
- [Release Updates Signup](https://reui.io/blocks/marketing/cta/cta-14) — `cta-14`
- [Outcome Checklist CTA](https://reui.io/blocks/marketing/cta/cta-15) — `cta-15`
- [Sales Contact CTA](https://reui.io/blocks/marketing/cta/cta-16) — `cta-16`
- [Review Rating CTA](https://reui.io/blocks/marketing/cta/cta-17) — `cta-17`

## Marketing / FAQ (6)

- [Category Tabs FAQ](https://reui.io/blocks/marketing/faq/faq-1) — `faq-1`
- [Two-Column FAQ](https://reui.io/blocks/marketing/faq/faq-2) — `faq-2`
- [Open Answers FAQ](https://reui.io/blocks/marketing/faq/faq-3) — `faq-3`
- [Single-Column FAQ](https://reui.io/blocks/marketing/faq/faq-4) — `faq-4`
- [Support Sidecard FAQ](https://reui.io/blocks/marketing/faq/faq-5) — `faq-5`
- [Support Footer FAQ](https://reui.io/blocks/marketing/faq/faq-6) — `faq-6`

## Marketing / Hero (16)

- [MCP Usage Hero](https://reui.io/blocks/marketing/hero/hero-1) — `hero-1`
- [Revenue Console Hero](https://reui.io/blocks/marketing/hero/hero-2) — `hero-2`
- [Capability Chips Hero](https://reui.io/blocks/marketing/hero/hero-3) — `hero-3`
- [People Console Hero](https://reui.io/blocks/marketing/hero/hero-4) — `hero-4`
- [Integrations Hero](https://reui.io/blocks/marketing/hero/hero-5) — `hero-5`
- [Security Console Hero](https://reui.io/blocks/marketing/hero/hero-6) — `hero-6`
- [Console-First Waitlist](https://reui.io/blocks/marketing/hero/hero-7) — `hero-7`
- [Waitlist Hero](https://reui.io/blocks/marketing/hero/hero-8) — `hero-8`
- [Tabbed Console Hero](https://reui.io/blocks/marketing/hero/hero-9) — `hero-9`
- [Code Editor Hero](https://reui.io/blocks/marketing/hero/hero-10) — `hero-10`
- [Feature Swap Hero](https://reui.io/blocks/marketing/hero/hero-11) — `hero-11`
- [Brand Cloud Hero](https://reui.io/blocks/marketing/hero/hero-12) — `hero-12`
- [Creator Cloud Hero](https://reui.io/blocks/marketing/hero/hero-13) — `hero-13`
- [Split Header Hero](https://reui.io/blocks/marketing/hero/hero-14) — `hero-14`
- [Linked Features Hero](https://reui.io/blocks/marketing/hero/hero-15) — `hero-15`
- [Built-to-Ship Hero](https://reui.io/blocks/marketing/hero/hero-16) — `hero-16`

## Marketing / How It Works (5)

- [Three-Step Explainer](https://reui.io/blocks/marketing/how-it-works/how-it-works-1) — `how-it-works-1`
- [Onboarding Step Cards](https://reui.io/blocks/marketing/how-it-works/how-it-works-2) — `how-it-works-2`
- [Setup Guide Cards](https://reui.io/blocks/marketing/how-it-works/how-it-works-3) — `how-it-works-3`
- [Product Tour Tabs](https://reui.io/blocks/marketing/how-it-works/how-it-works-4) — `how-it-works-4`
- [Vertical Demo Tabs](https://reui.io/blocks/marketing/how-it-works/how-it-works-5) — `how-it-works-5`

## Marketing / Pricing (8)

- [Seat Stepper Pricing](https://reui.io/blocks/marketing/pricing/pricing-1) — `pricing-1`
- [Plan Comparison](https://reui.io/blocks/marketing/pricing/pricing-2) — `pricing-2`
- [Per-Seat Pricing](https://reui.io/blocks/marketing/pricing/pricing-3) — `pricing-3`
- [Customer Logo Pricing](https://reui.io/blocks/marketing/pricing/pricing-4) — `pricing-4`
- [Pricing FAQ Links](https://reui.io/blocks/marketing/pricing/pricing-5) — `pricing-5`
- [Agency Pricing](https://reui.io/blocks/marketing/pricing/pricing-6) — `pricing-6`
- [Upgrade Plan Dialog](https://reui.io/blocks/marketing/pricing/pricing-7) — `pricing-7`
- [Usage Limit Upgrade](https://reui.io/blocks/marketing/pricing/pricing-8) — `pricing-8`
