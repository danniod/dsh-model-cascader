/**
 * Styles for the shadowed command popup shell (`conversation.input.overlay`
 * cell `command-popup`).
 *
 * The generic half mirrors the shipped popupSelect card so every non-model
 * popupSelect command looks exactly as before; the model half reuses the
 * cascade panel styles from `styles.js` inside a card laid out like the
 * shipped overlay but wide enough for the two panes.
 */
export const COMMAND_POPUP_CSS = `
/* Shared overlay card: bottom-anchored above the composer, never wider than
 * the composer card itself. */
.ms-cmd-card {
  position: absolute;
  bottom: calc(100% + 4px);
  left: 0;
  right: 0;
  box-sizing: border-box;
  z-index: 100;
  padding: 4px;
  display: flex;
  flex-direction: column;
  min-width: min(220px, 100%);
  max-width: 100%;
  max-height: 320px;
  overflow: hidden;
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  border: 0;
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent);
  outline: none;
  color: var(--dsw-alias-label-primary);
}

/* The /model popup reuses the composer picker's two-pane panel: same width
 * budget as the seat menu, with the card sized to the composer below it. */
.ms-cmd-model {
  right: auto;
  width: min(568px, 100%);
  padding: 6px;
  max-height: min(600px, calc(100dvh - 96px));
}
.ms-cmd-model .ms-root { width: auto; min-width: 0; }

/* Generic popupSelect shell (mirrors PopupSelectView.module.css). */
.ms-popup-viewport { display: flex; flex-direction: column; min-height: 0; overflow-y: auto; }
.ms-popup-row { display: flex; align-items: center; gap: 6px; padding: 5px 7px; border-radius: var(--dsw-radius-md); cursor: pointer; font-size: 12px; color: var(--dsw-alias-label-primary); }
.ms-popup-row-active { background: var(--dsw-alias-interactive-bg-hover); }
.ms-popup-label { display: flex; align-items: baseline; gap: 4px; flex: 0 1 auto; min-width: 0; }
.ms-popup-label-text { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-popup-badge { flex: none; align-self: flex-start; margin-top: -1px; color: var(--dsw-alias-label-tertiary); font-size: 8px; line-height: 10px; font-weight: 600; letter-spacing: .2px; }
.ms-popup-detail { flex: 1; min-width: 0; font-size: 11px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-popup-check { display: inline-flex; flex: none; margin-left: auto; color: var(--dsw-alias-label-primary); }
.ms-popup-check svg { width: 14px; height: 14px; }
.ms-popup-status { padding: 7px 8px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.ms-popup-search { margin: 2px 0 3px; padding: 5px 7px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; font-size: 12px; color: var(--dsw-alias-label-primary); outline: none; }
.ms-popup-error { display: flex; align-items: center; gap: 6px; padding: 5px 7px; font-size: 11px; color: var(--dsw-alias-state-error-primary); }
.ms-popup-error-text { flex: 1; overflow: hidden; text-overflow: ellipsis; }
.ms-popup-retry { padding: 2px 7px; border: .5px solid var(--dsw-alias-border-inverted); border-radius: var(--dsw-radius-sm); background: transparent; font-size: 11px; color: var(--dsw-alias-label-primary); cursor: pointer; }
`
