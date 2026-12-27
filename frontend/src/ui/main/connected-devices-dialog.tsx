import { css } from '@linaria/core'
import { ClientPresence } from '@remote-mixer/types'
import { useState } from 'react'

import { sendApiMessage } from '../../api/api-wrapper'
import { getOperatorName, setOperatorName } from '../../hooks/operator-name'
import { showDialog } from '../overlays/dialog'
import { buttonOk } from '../overlays/buttons'
import { Icon } from '../icons/icon'
import { iconPencil } from '../icons'
import { baseline, successShade, textShade } from '../styles'

import { showOperatorNameDialog } from './operator-name-dialog'

const container = css`
  min-width: ${baseline(40)};
`

const title = css`
  margin-top: 0;
  color: ${textShade(0)};
`

const row = css`
  display: flex;
  align-items: center;
  gap: ${baseline(2)};
  padding: ${baseline()};
  color: ${textShade(0)};
`

const dot = css`
  width: ${baseline(2)};
  height: ${baseline(2)};
  border-radius: 50%;
  background: ${successShade(0)};
  flex: 0 0 auto;
`

const name = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const selfLabel = css`
  color: ${textShade(1)};
  font-style: italic;
`

const editButton = css`
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  margin-left: auto;
  border: none;
  background: transparent;
  padding: ${baseline()};
  cursor: pointer;

  &:active {
    opacity: 0.7;
  }
`

interface ConnectedDevicesDialogProps {
  clients: ClientPresence[]
  selfId: string | null
}

export function ConnectedDevicesDialog({
  clients,
  selfId,
}: ConnectedDevicesDialogProps) {
  // keep the self name editable in-place for this dialog instance; the presence
  // roster passed here is a snapshot, so update it locally after an edit
  const [selfName, setSelfName] = useState<string | null>(() => {
    const self = clients.find(client => client.id === selfId)
    return self?.name ?? null
  })

  const editSelfName = () => {
    const currentName = getOperatorName() ?? selfName ?? ''
    void showOperatorNameDialog({
      initialName: currentName,
      title: 'Edit your name',
      subtitle: 'This name is shown to other connected operators.',
      confirmLabel: 'Save',
      dialogTitle: 'Edit name',
      showCloseButton: true,
      closeOnBackDrop: true,
    }).then(name => {
      if (name) {
        setOperatorName(name)
        sendApiMessage({ type: 'set-name', name })
        setSelfName(name)
      }
    })
  }

  return (
    <div className={container}>
      <h2 className={title}>Connected devices</h2>
      {clients.length === 0 && <div className={row}>No devices connected</div>}
      {clients.map(client => {
        const isSelf = client.id === selfId
        const displayName = isSelf && selfName !== null ? selfName : client.name
        return (
          <div key={client.id} className={row}>
            <span className={dot} />
            <span className={name}>{displayName || 'Unnamed'}</span>
            {isSelf && <span className={selfLabel}>(you)</span>}
            {isSelf && (
              <button
                className={editButton}
                onClick={editSelfName}
                aria-label="Edit your name"
                title="Edit name"
              >
                <Icon icon={iconPencil} hoverable />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export async function showConnectedDevicesDialog(
  clients: ClientPresence[],
  selfId: string | null
): Promise<void> {
  await showDialog(
    <ConnectedDevicesDialog clients={clients} selfId={selfId} />,
    [buttonOk],
    {
      showCloseButton: true,
      closeOnBackDrop: true,
    }
  )
}
