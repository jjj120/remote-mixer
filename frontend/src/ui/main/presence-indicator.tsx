import { css } from '@linaria/core'
import { useEffect, useMemo } from 'react'

import { usePresence } from '../../api/state'
import { sendApiMessage } from '../../api/api-wrapper'
import { getOperatorName, setOperatorName } from '../../hooks/operator-name'
import { hasActiveOverlays } from '../overlays/overlay'
import {
  baseline,
  zCornerOverlay,
  successShade,
  errorShade,
  iconShade,
} from '../styles'
import { cx } from '../../util/styles'

import { showOperatorNameDialog } from './operator-name-dialog'
import { showConnectedDevicesDialog } from './connected-devices-dialog'

const topRight = css`
  position: absolute;
  z-index: ${zCornerOverlay};
  transform: translate3d(0, 0, 0);
  top: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: ${baseline(2)};
  padding: ${baseline(2)};
`

const nameButton = css`
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  font-size: 0.9em;
  font-weight: 500;
  color: ${iconShade(1)};
  user-select: none;
  max-width: ${baseline(28)};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: ${iconShade(0)};
  }

  &:active {
    opacity: 0.7;
  }
`

const dot = css`
  width: ${baseline(2)};
  height: ${baseline(2)};
  border-radius: 50%;
  border: none;
  padding: 0;
  cursor: pointer;
  flex: 0 0 auto;

  &:active {
    opacity: 0.7;
  }
`

const dotGreen = css`
  background: ${successShade(0)};
`

const dotRed = css`
  background: ${errorShade(0)};
`

let namePromptStarted = false

export function PresenceIndicator() {
  const { selfId, clients } = usePresence()

  const otherClients = useMemo(() => {
    // before the first sync sets our own id we cannot tell "me" from the others
    if (selfId === null) return []
    return clients.filter(client => client.id !== selfId)
  }, [clients, selfId])

  const displayedClient = useMemo(() => {
    if (otherClients.length === 0) return null
    return otherClients.reduce((latest, client) =>
      client.lastChange > latest.lastChange ? client : latest
    )
  }, [otherClients])

  useEffect(() => {
    if (getOperatorName()) return
    if (namePromptStarted) return
    namePromptStarted = true

    void showOperatorNameDialog().then(name => {
      if (name) {
        setOperatorName(name)
        sendApiMessage({ type: 'set-name', name })
      }
    })
  }, [])

  const openDevicesList = () => {
    if (hasActiveOverlays()) return
    void showConnectedDevicesDialog(clients, selfId)
  }

  const hasOtherClients = otherClients.length > 0

  return (
    <div className={topRight}>
      {displayedClient && (
        <button
          className={nameButton}
          onClick={openDevicesList}
          title={displayedClient.name || 'Unnamed'}
        >
          {displayedClient.name || 'Unnamed'}
        </button>
      )}
      <button
        className={cx(dot, hasOtherClients ? dotRed : dotGreen)}
        onClick={openDevicesList}
        aria-label={
          hasOtherClients
            ? 'Other operators connected'
            : 'No other operators connected'
        }
      />
    </div>
  )
}
