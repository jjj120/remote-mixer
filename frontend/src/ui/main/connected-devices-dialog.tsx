import { css } from '@linaria/core'
import { ClientPresence } from '@remote-mixer/types'

import { showDialog } from '../overlays/dialog'
import { buttonOk } from '../overlays/buttons'
import { baseline, successShade, textShade } from '../styles'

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

interface ConnectedDevicesDialogProps {
  clients: ClientPresence[]
  selfId: string | null
}

export function ConnectedDevicesDialog({
  clients,
  selfId,
}: ConnectedDevicesDialogProps) {
  return (
    <div className={container}>
      <h2 className={title}>Connected devices</h2>
      {clients.length === 0 && <div className={row}>No devices connected</div>}
      {clients.map(client => (
        <div key={client.id} className={row}>
          <span className={dot} />
          <span className={name}>{client.name || 'Unnamed'}</span>
          {client.id === selfId && <span className={selfLabel}>(you)</span>}
        </div>
      ))}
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
