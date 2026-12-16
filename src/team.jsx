/**
 * Agent-teamwork switch for the seat's footer.
 *
 * The shipped build renders this setting as a `conversation.input.model.options`
 * row that drills into its own detail pane. Because this plugin replaces the
 * whole seat, that row never renders; the switch lives here instead, next to the
 * sort and reasoning controls, and stays visible in both views.
 *
 * Two facts decide whether the row exists at all:
 * - The `agentTeam` projection is absent when the agent-team host unit is not
 *   mounted, so a profile without it shows nothing rather than a dead control.
 * - Team mode belongs to a root Session; a subagent Session gets no row. Both
 *   checks are the ones the shipped row uses: the addressed child on the session
 *   snapshot, and the listed origin of the session in the sessions store.
 *
 * Disabling is the destructive direction, so it asks first — but inline, because
 * this menu stays open. The shipped build closes the menu and raises a
 * `shell.overlay` dialog for the same question; an inline confirmation avoids a
 * second registration and keeps the answer next to the switch.
 *
 * The explanation of what teamwork does is behind a circled-i hint rather than a
 * paragraph under the switch: a permanently open paragraph competed with the
 * list for height and made the row taller than the controls above it.
 */

import { useCallback, useState } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'

import { InfoTip } from './InfoTip.jsx'

/**
 * @param props - seat standard props plus the Team write channel.
 * @param props.useProjection - key-addressed projection reader.
 * @param props.useSession - this session's snapshot selector.
 * @param props.useSessions - the sessions store selector.
 * @param props.sessionId - the session this seat belongs to.
 * @param props.locked - the composer refuses interaction while true.
 * @param props.setTeamMode - saves one Team selection for a session; resolves to
 *   a failure message, or null on success. Absent when the agent-team host unit
 *   is off.
 * @param props.reportFailure - surfaces a failed save through the seat's toast.
 * @param props.t - translator bound to this plugin's namespace.
 */
export function TeamRow({
  useProjection,
  useSession,
  useSessions,
  sessionId,
  locked,
  setTeamMode,
  reportFailure,
  t,
}) {
  const addressedChild = useSession((snapshot) => snapshot.subagent !== null)
  const listedChild = useSessions(
    (state) => state.byId?.[sessionId]?.origin === 'subagent',
  )
  const mode = useProjection('agentTeam')
  const modelSelection = useProjection('modelSelection')
  const [pending, setPending] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const save = useCallback((enabled) => {
    if (setTeamMode === undefined) return
    setPending(true)
    setConfirming(false)
    void setTeamMode(sessionId, enabled).then(
      (failure) => {
        if (failure !== null) reportFailure(t('teamFailed', { message: failure }))
      },
      (error) => {
        reportFailure(t('teamFailed', {
          message: error instanceof Error ? error.message : String(error),
        }))
      },
    ).finally(() => setPending(false))
  }, [setTeamMode, sessionId, reportFailure, t])

  const request = useCallback((next) => {
    // Turning it off mid-conversation costs cache reuse and raises later token
    // cost, so a conversation that already used a model asks before switching.
    if (!next && modelSelection !== undefined && modelSelection.lastUsed !== null) {
      setConfirming(true)
      return
    }
    save(next)
  }, [modelSelection, save])

  if (addressedChild || listedChild || mode === undefined) return null

  const disabled = locked || pending || modelSelection === undefined

  return (
    <div className="ms-team">
      <div className="ms-team-row">
        <span className="ms-team-label">{t('teamLabel')}</span>
        <InfoTip text={t('teamDescription')} label={t('teamAbout')} t={t} />
        {setTeamMode === undefined ? (
          <span className="ms-team-note">{t('teamUnavailable')}</span>
        ) : (
          <Switch
            checked={mode.enabled}
            disabled={disabled}
            label={t('teamLabel')}
            onChange={request}
          />
        )}
      </div>
      {confirming && (
        <div className="ms-team-confirm" role="alertdialog" aria-label={t('teamDisableTitle')}>
          <p className="ms-team-desc">{t('teamDisableDescription')}</p>
          <p className="ms-team-desc">{t('teamDisableWarning')}</p>
          <div className="ms-footer ms-actions-right">
            <button
              type="button"
              className="ms-btn"
              onClick={() => setConfirming(false)}
            >
              {t('teamDisableCancel')}
            </button>
            <button
              type="button"
              className="ms-btn ms-danger"
              disabled={pending}
              onClick={() => save(false)}
            >
              {t('teamDisableConfirm')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
