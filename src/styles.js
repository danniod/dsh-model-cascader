/**
 * Component styles, rendered as a `<style>` element by the pane so unmounting
 * removes them with the component.
 *
 * Every color, radius and font comes from the host theme's `--dsw-*` tokens so
 * the picker follows light/dark and any user theme instead of hard-coding a
 * palette.
 *
 * The menu card itself is styled by the host with `.menu` + `.settingsMenu`,
 * which caps a detail pane at 240px wide — far too narrow for two columns. The
 * first rule widens the card only while this pane is inside it, keyed off the
 * host's stable `data-model-menu` attribute rather than a hashed class name.
 *
 * Typography is deliberately a two-step scale, taken from the shipped menu so
 * the replacement reads as the same material: 13px/20px for anything the reader
 * chooses (rows, the search field, the teamwork switch) and 12px/18px for
 * supporting text (captions, rates, buttons, empty states). Every rule that sets
 * a size therefore states both its size and its line height.
 */
export const CSS = `
[data-model-menu]:has(.ms-root) { width:fit-content; max-width:min(620px, calc(100vw - 24px)); max-height:min(600px, calc(100dvh - 96px)); }
/* The card is a flex column capped by the rule above, and .ms-root fills what
 * is left of it. The two panes are the only shrinkable part, so the footer and
 * the session options below it stay visible and the panes scroll instead. */
.ms-root { display:flex; flex-direction:column; gap:8px; flex:1 1 auto; min-height:0; width:min(560px, calc(100vw - 64px)); padding:2px 2px 4px; color:var(--dsw-alias-label-primary); font-size:13px; line-height:20px; }
.ms-search { width:100%; box-sizing:border-box; background:transparent; border:1px solid var(--dsw-alias-border-l1); border-radius:6px; padding:5px 8px; color:inherit; outline:none; font:inherit; }
.ms-search:focus { border-color:var(--dsw-alias-brand-primary); }
.ms-search::placeholder { color:var(--dsw-alias-label-secondary); }
.ms-cols { display:flex; flex:none; height:clamp(180px, 44dvh, 340px); gap:6px; }
.ms-col-wrap { display:flex; flex-direction:column; min-width:0; min-height:0; }
.ms-col-head { display:flex; align-items:center; flex:none; min-height:20px; padding:0 4px 2px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:18px; font-weight:500; }
.ms-col-head-models { gap:6px; }
/* The rate column header is pushed to the right edge so it lines up with the
 * right-aligned rate values in the rows below it. */
.ms-sort-rate { margin-left:auto; }
.ms-sort { display:inline-flex; align-items:center; gap:3px; padding:1px 5px; border:1px solid transparent; border-radius:4px; background:transparent; color:inherit; cursor:pointer; font:inherit; font-size:12px; line-height:18px; }
.ms-sort:hover { background:var(--dsw-alias-bg-layer-2); }
.ms-sort.ms-on { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
.ms-sort-hint { opacity:.6; font-variant-numeric:tabular-nums; }
/* Inline icons sit on the text baseline by default, which pushes a 12px glyph
 * above the 18px line. Middle-align both sort icons with the caption text. */
.ms-sort-hint svg { vertical-align: middle; }
.ms-sort-arrow { opacity:.8; font-size:11px; line-height:14px; }
.ms-col { flex:1 1 auto; min-width:0; min-height:0; overflow-x:hidden; overflow-y:auto; border:1px solid var(--dsw-alias-border-l1); border-radius:6px; background:var(--dsw-alias-bg-layer-1); scrollbar-width:thin; }
/* Left column is sized by its longest provider name, capped at 36 character
 * widths; overlong names ellipsize. The right column takes the remaining space. */
.ms-col-wrap-providers { flex:0 0 auto; width:fit-content; max-width:36ch; }
.ms-col-wrap-models { flex:1 1 0; }
.ms-col-providers, .ms-col-models { width:100%; }
.ms-col::-webkit-scrollbar { width:6px; }
.ms-col::-webkit-scrollbar-thumb { background:var(--dsw-alias-border-l2); border-radius:3px; }
.ms-item { display:flex; align-items:center; gap:6px; width:100%; box-sizing:border-box; min-height:28px; padding:4px 8px; border:0; background:transparent; color:inherit; text-align:left; cursor:pointer; border-radius:4px; font:inherit; }
.ms-item:hover { background:var(--dsw-alias-bg-layer-2); }
.ms-item[aria-selected="true"] { background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); }
.ms-item.ms-kb-focus { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:-2px; }
.ms-item[aria-selected="true"].ms-kb-focus { outline-color:var(--dsw-alias-bg-base); }
.ms-item:disabled { opacity:.45; cursor:default; }
.ms-name { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ms-rate { margin-left:auto; font-variant-numeric:tabular-nums; opacity:.75; font-size:12px; line-height:18px; flex:none; }
.ms-empty { padding:12px 8px; text-align:center; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:18px; }
.ms-footer { display:flex; flex-wrap:wrap; align-items:center; gap:4px 6px; flex:none; min-width:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:18px; }
/* Effort choices: one capsule divided by single vertical rules; the row wraps
 * the whole capsule instead of squeezing it. */
.ms-segmented { display:inline-flex; flex:none; box-sizing:border-box; height:24px; max-width:100%; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; overflow:hidden; color:var(--dsw-alias-label-primary); }
.ms-seg { flex:none; display:inline-flex; align-items:center; margin:0; padding:0 11px; border:0; border-left:1px solid var(--dsw-alias-border-l1); background:transparent; color:inherit; cursor:pointer; font:inherit; font-size:12px; line-height:20px; white-space:nowrap; transition:background-color .12s ease; }
.ms-seg:first-child { border-left:0; }
.ms-seg:hover:not(:disabled) { background:var(--dsw-alias-bg-layer-2); }
.ms-seg.ms-on { background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); }
.ms-seg:disabled { opacity:.45; cursor:default; }
/* Dialog actions sit at the right edge of their row, wrapping as a unit. */
.ms-actions-right { margin-left:auto; }
/* Setting captions match the shipped SettingsRow title (14px/20px). */
.ms-setting-label { color:var(--dsw-alias-label-primary); font-size:14px; line-height:20px; }
.ms-btn { padding:2px 9px; border:1px solid var(--dsw-alias-border-l1); border-radius:5px; background:transparent; color:inherit; cursor:pointer; font:inherit; font-size:12px; line-height:18px; }
.ms-btn:hover { background:var(--dsw-alias-bg-layer-2); }
.ms-btn.ms-on { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
.ms-current { margin:0 0 0 auto; flex:0 1 auto; min-width:14ch; max-width:100%; opacity:.7; font-size:12px; line-height:18px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ms-gear { display:flex; align-items:center; gap:8px; width:100%; padding:6px 10px; border:0; background:transparent; color:inherit; cursor:pointer; border-radius:4px; font:inherit; }
.ms-gear:hover { background:var(--dsw-alias-bg-layer-2); }
.ms-gear:disabled { opacity:.45; cursor:default; }
.ms-warn { margin:0; padding:6px 8px; border-radius:5px; background:var(--dsw-alias-interactive-bg-hover-danger); color:var(--dsw-alias-state-error-primary); font-size:12px; line-height:18px; }
.ms-selected { background:var(--dsw-alias-interactive-bg-selected, var(--dsw-alias-brand-primary)); }
.ms-check { margin-left:auto; display:inline-flex; flex:none; align-items:center; }
.ms-badge { flex:none; }
/* Hosts a slot-provided label (name, rate, load icon) and keeps the row's own
 * rate column at the right edge; the label truncates instead of pushing it out. */
.ms-label { display:flex; align-items:center; gap:6px; flex:1 1 auto; min-width:0; overflow:hidden; }
.ms-label > span { min-width:0; }
/* Same 2px inline inset as .ms-root so the teamwork label starts on the same
 * x as the effort label inside the panel above it. */
.ms-team { display:flex; flex-direction:column; gap:4px; flex:none; padding:4px 2px 2px; border-top:1px solid var(--dsw-alias-border-l1); }
/* Footer rows share one rhythm: both the team switch and the "Other" toggle
 * use the same 24px row height, 14px/20px label and 6px gap, so the footer
 * reads as a single group instead of two different controls. */
.ms-team-row { display:flex; align-items:center; gap:6px; height:24px; }
.ms-team-label { font-weight:400; font-size:14px; line-height:20px; }
.ms-team-note { margin-left:auto; opacity:.7; font-size:12px; line-height:18px; }
.ms-team-row > :last-child { margin-left:auto; }
.ms-team-desc { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:18px; }
.ms-team-confirm { display:flex; flex-direction:column; gap:4px; padding:6px 8px; border:1px solid var(--dsw-alias-border-l1); border-radius:6px; background:var(--dsw-alias-bg-layer-1); }
.ms-btn.ms-danger { border-color:var(--dsw-alias-state-error-primary); color:var(--dsw-alias-state-error-primary); }
.ms-btn.ms-danger:hover { background:var(--dsw-alias-interactive-bg-hover-danger); }
/* Foreign option entries mirrored from the shipped menu live behind one
 * expandable "Other" toggle. */
.ms-other { display:flex; flex-direction:column; gap:4px; flex:none; padding:0 2px; border-top:1px solid var(--dsw-alias-border-l1); }
.ms-other-toggle { display:flex; align-items:center; gap:6px; width:100%; height:24px; padding:0 2px; border:0; border-radius:var(--dsw-radius-md, 6px); background:transparent; color:inherit; cursor:pointer; font:inherit; text-align:left; }
.ms-other-toggle:hover:not(:disabled) { background:var(--dsw-alias-bg-layer-2); }
.ms-other-toggle:disabled { opacity:.45; cursor:default; }
.ms-other-label { flex:1 1 auto; min-width:0; font-weight:400; font-size:14px; line-height:20px; }
.ms-other-chevron { flex:none; color:var(--dsw-alias-label-tertiary); transition:transform 120ms ease; }
.ms-other-chevron-open { transform:rotate(180deg); }
.ms-other-list { display:flex; flex-direction:column; gap:2px; padding:2px 0 0; max-height:160px; overflow-y:auto; }
.ms-other-list[hidden] { display:none; }
/* Expanded foreign rows need room: let the two panes give some height back
 * so the menu card does not clip the option rows or the team switch. */
[data-model-menu]:has(.ms-other-list:not([hidden])) .ms-cols { height:clamp(140px, 30dvh, 260px); }
/* Detail pane opened from a foreign option row. */
.ms-detail-head { display:flex; align-items:center; gap:8px; flex:none; }
.ms-detail-title { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; line-height:20px; font-weight:500; }
.ms-detail-body { flex:1 1 auto; min-height:0; overflow-y:auto; padding:2px 0; }
/* Side popup card for a foreign option pane when the viewport has room. */
.ms-pane-popup { box-sizing:border-box; position:fixed; z-index:1102; display:flex; flex-direction:column; gap:6px; overflow:hidden; padding:6px; border:0; --dsw-elevation-stroke-color:var(--dsw-alias-border-l1); box-shadow:var(--dsw-elevation-prominent); color:var(--dsw-alias-label-primary); font-size:13px; line-height:20px; --dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2); --dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2); }
.ms-pane-head { display:flex; align-items:center; gap:8px; flex:none; }
.ms-pane-body { flex:1 1 auto; min-height:0; overflow-y:auto; padding:2px 0; }

/* Circled-i hint: a 14px glyph that keeps the row height of a 13px line, with
 * its explanation in a bubble that opens upward — the hints sit at the card's
 * bottom edge, where a downward popover would be clipped by overflow:hidden.
 * The bubble uses the host's tooltip tokens so a hint reads as a hint; painting
 * it with a surface token instead left it tinted by the translucent menu card
 * underneath, which read as a warning rather than as an explanation. */
.ms-info-wrap { position:relative; display:inline-flex; flex:none; align-items:center; }
.ms-info { display:inline-flex; align-items:center; justify-content:center; width:18px; height:18px; padding:0; border:0; border-radius:50%; background:transparent; color:var(--dsw-alias-label-caption); cursor:pointer; }
.ms-info:hover, .ms-info[aria-expanded="true"] { color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-layer-2); }
.ms-info:focus-visible { outline:none; box-shadow:0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); }
.ms-tip { position:absolute; bottom:calc(100% + 6px); left:-6px; z-index:1; box-sizing:border-box; width:max-content; max-width:min(260px, 52vw); padding:6px 22px 6px 9px; border-radius:var(--dsw-radius-sm, 6px); background:var(--dsw-alias-tooltip-bg); box-shadow:var(--dsw-elevation-prominent); color:var(--dsw-alias-tooltip-label); font-size:12px; line-height:18px; white-space:normal; overflow-wrap:break-word; }
.ms-tip-close { position:absolute; top:3px; right:3px; width:16px; height:16px; padding:0; border:0; border-radius:4px; background:transparent; color:inherit; opacity:.6; font-size:13px; line-height:14px; cursor:pointer; }
.ms-tip-close:hover { opacity:1; background:color-mix(in srgb, currentColor 18%, transparent); }
`
