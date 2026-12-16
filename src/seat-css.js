/**
 * Chrome for the replaced composer model seat: the trigger chip and the
 * portaled menu card. Geometry and tokens mirror the shipped model seat so the
 * replacement reads as the same material and stays anchored above the trigger.
 *
 * `--dsh-composer-model-*-display` are the host's responsive switches: when the
 * tool row runs out of room it hides our captions and shows only the data glyph.
 */
export const SEAT_CSS = `
.ms-seat { position: relative; min-width: 0; }

.ms-trigger {
  anchor-name: var(--ms-anchor);
  display: flex; align-items: center; gap: 4px;
  min-width: 0; max-width: 360px; height: 28px;
  padding: 0 4px 0 8px;
  border: none; border-radius: var(--dsw-radius-sm);
  background: transparent; color: var(--dsw-alias-label-secondary);
  font-size: 13px; line-height: 20px; font-weight: 400; cursor: pointer; outline: none;
}
@media (hover: hover) {
  .ms-trigger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
}
.ms-trigger:focus-visible:not([data-selection-focus]) {
  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
}
.ms-trigger:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }
.ms-trigger-icon { display: var(--dsh-composer-model-icon-display, none); flex: 0 0 auto; }
.ms-trigger-label {
  display: var(--dsh-composer-model-text-display, block);
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ms-trigger-effort {
  display: var(--dsh-composer-model-text-display, block);
  flex-shrink: 1000; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: var(--dsw-alias-label-caption);
}
.ms-chevron { flex: 0 0 auto; color: var(--dsw-alias-label-caption); transition: transform 120ms ease; }
.ms-chevron-open { transform: rotate(180deg); }

.ms-menu {
  box-sizing: border-box; position: fixed;
  position-anchor: var(--ms-anchor);
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  left: 12px; right: anchor(right); bottom: calc(anchor(top) + 8px);
  align-self: safe end; justify-self: safe end;
  margin: 0; z-index: 1100;
  display: flex; flex-direction: column;
  width: fit-content; height: fit-content;
  min-width: min(240px, calc(100vw - 24px));
  max-width: min(620px, calc(100vw - 24px));
  max-height: min(600px, calc(100dvh - 96px));
  overflow: hidden; padding: 6px; border: 0;
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}

/* Supporting chrome keeps the 12px/18px step the card uses for everything that
 * is not a list row, so the view switch and the gear match the footer controls. */
.ms-viewbar { display: flex; align-items: center; gap: 6px; flex: none; padding: 2px 2px 0;
  font-size: 12px; line-height: 18px; }
/* The title holds the left edge; both actions sit together on the right. */
.ms-viewbar-label { margin-right: auto; font-size: 14px; line-height: 20px; }
.ms-viewbar-actions { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; }
.ms-viewbar-btn { display: inline-flex; align-items: center; gap: 6px; }
.ms-gear-btn { display: inline-flex; align-items: center; gap: 6px;
  padding: 2px 9px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 5px;
  background: transparent; color: inherit; cursor: pointer; font: inherit;
  font-size: 12px; line-height: 18px; }
.ms-gear-btn:hover { background: var(--dsw-alias-bg-layer-2); }
`

/**
 * Chrome for the native-mode return row. It is registered into the shipped
 * picker's `conversation.input.model.options` slot, so it appears at the bottom
 * of the native panel. A top rule separates this ACTION from the value rows
 * above it, and the outlined box reads as a button to press rather than a value
 * to choose. Tokens follow the host theme just like the cascade seat.
 *
 * Kept as a separate export so the native row can inject only the CSS it needs
 * without pulling in the whole cascade menu chrome.
 */
export const NATIVE_ROW_CSS = `
.ms-native-action { width: 100%; box-sizing: border-box; padding: 4px 0 0;
  margin-top: 4px; border-top: 1px solid var(--dsw-alias-border-l1); }
.ms-native-btn { display: flex; align-items: center; justify-content: center; gap: 6px;
  width: 100%; box-sizing: border-box; padding: 5px 9px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 5px;
  background: transparent; color: inherit; cursor: pointer; font: inherit;
  font-size: 12px; line-height: 18px; }
.ms-native-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.ms-native-glyph { display: inline-flex; flex: 0 0 auto; opacity: .8; }
`
