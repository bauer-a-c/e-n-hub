<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Trafo-Hub
- Sidebar hierarchy uses parent metadata and always-visible nested lists; search reuses the flat registry so all destinations remain searchable.
- Regional KPI data descriptions are optional KPI-level metadata edited through card popovers; cards, all years' tooltips and exports share kpi_targets.data_label, preserving existing access rules and keeping annual value entry separate.
- Audit presentation uses pure snapshot diffs and Berlin-day grouping; user-scoped detail reads reuse read-only dialogs, with deleted-record snapshots, preserving existing access rules.
- Hub-wide search uses a user-scoped, paginated browser query through existing RLS and a pure German-sorted index; shared read-only detail dialogs prevent search from bypassing edit rules.
- Theme selection uses a root provider and pre-paint browser-storage bootstrap with semantic CSS tokens; the shared header toggle preserves the preference across navigation without changing account data.
- Dashboard partner sections use a pure grouping helper and the shared German comparator without mutating stored profiles, keeping grouping and ordering testable.
- Advisory dashboard profiles reuse partner administration with a separate app_settings key and a pure ungrouped last-name sort, preserving existing settings access and partner records.
- Newsletter issues use lead-only RPCs for creation, title/deadline editing, ordering and closure; edits preserve closure and contribution assignments. RLS and a row-locking trigger enforce contribution locks through the end of the Berlin deadline day, preserving ownership rules and lead overrides. Exports read current contributions into the sanitized supplied workbook.
- Activity creation and list-page editing reuse shared VisitDialog, EventDialog and ProjectDialog modules so validation and persistence stay identical across entry points.
- Presentation ordering uses shared pure German-label and activity-end-date helpers without mutating cached data; tables and their exports share ordered rows to prevent inconsistent ordering.
- Attendance detail lists and form rows share a pure German-name sort that preserves source indices; editing and deletion must target the original draft row, not its display position.
- Workshop agreement warnings share a pure participant-based helper and a clickable popover across all three lists; derive warnings from current agreement data rather than storing a separate flag to avoid stale indicators.
- Project update notes are optional persisted text submitted only for edits; an empty note clears the indicator, so creation remains unchanged.
- Account deletion uses an authenticated lead-only server function with self-deletion protection and hard auth deletion; profile cascades clean notices while activity audit snapshots remain intact, preserving project records.
- Excel import entry points share a mode-specific ImportHelp popover using parser constants for required columns, so explanations match each import without changing its behavior.
- Notices subscribe to recipient-filtered database changes inside an effect, refetch on subscription/reconnection, and remove their channel on cleanup; a background refetch covers missed events without showing pop-ups.
- Table title searches share TitleSearch and pure titleSearch helpers; suggestions and exported rows use the same matching rule to keep the four activity views consistent.
- New activity forms initialize responsible partners through initialActivityPartners using the signed-in profile's organization; abbreviation display is opt-in on OrgMultiSelect to leave unrelated content forms unchanged.
- Access control lives in Postgres RLS + security-definer helpers (has_role, can_edit, is_active_user); UI checks are cosmetic only. Why: spec requires DB-level enforcement.
- Shared dropdowns, organizations and internal settings require an active user for reads; only branding is public, preserving the sign-in logo without exposing internal content.
- Audit columns (created_by/_initials/_org, updated_*) are set by the set_audit trigger, never by the client. Why: initials must come from login.
- KPI math lives in pure functions in src/lib/kpi.ts with tests. Why: report and dashboard must show identical numbers.
- Keep Recharts axes as direct chart children, never inside React fragments; explicit tick colors and nonanimated charts preserve labels in the shared full-card PNG/Excel/PDF capture. Single-card PDFs use a dynamically imported browser PDF library and one aspect-matched page to prevent clipping.
- Logo is stored as data URL in app_settings 'branding' (public buckets are blocked in this workspace).
- WZ visibility is stored separately as hidden codes in app_settings 'wz_visibility'; useWz supplies selectable values while the official classification stays immutable, preserving existing company data.
- Dashboard block availability uses the shared registry and app_settings 'dashboard_blocks'; both the picker and rendered layouts filter unavailable IDs, retaining personal layouts for later re-enabling. Poll every ten seconds to update already-open dashboards; existing settings RLS restricts writes to lead admins.

- Excel exports share ExportSpec and exportMetadata, with filter labels supplied by each view and a notice on every worksheet; this keeps filenames and exported filter context consistent without changing data selection.
- Sequential company import forms keep stable source-group indices and independent drafts; pure skip/resolve helpers omit skipped companies and counts without shifting assignments, with client-generated IDs for deterministic resolution.
- Company rejection and both merge entry points use active-lead-only atomic database RPCs; all references (including project arrays) transfer together, active attendance collisions sum into one row, and audit snapshots/shared activities survive rejection.

- Keep event form relabeling presentation-only: active event partners still use organizer_company_ids and list links use signature_list_url; this preserves existing records and validation.
- Initials prefill/merge via pure src/lib/activityInitials.ts; visit 'Workshop' intent drives stored in_workshop/workshop_id.
- Roles rank lead_admin (Super-Admin) > project_lead (Projektleitung, cross-org edit/archive/notices, no system admin) > partner_admin (own org) > partner_user; permissions use highestRole() in src/lib/hub.ts and DB helpers. Why: user wants the highest role to always win.
