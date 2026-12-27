import { css } from '@linaria/core'
import { ApiSceneStoreResultMessage } from '@remote-mixer/types'
import { ReactElement, useEffect, useState } from 'react'

import { sendApiMessage } from '../../api/api-wrapper'
import { sceneStoreResultEvent, stateEvents } from '../../api/state'
import { showDialog } from '../overlays/dialog'
import { showModal } from '../overlays/modal'
import { buttonCancel, buttonOk } from '../overlays/buttons'
import { baseline, errorShade, textShade } from '../styles'
import { Button } from '../buttons/button'
import { Input } from '../forms/input'
import { iconClose, iconOk, iconSave } from '../icons'

const confirmText = css`
  margin: 0;
  color: ${textShade(0)};
`

const dangerText = css`
  margin-top: ${baseline(2)};
  color: ${errorShade(0)};
  font-weight: bold;
`

const pinRow = css`
  display: flex;
  align-items: center;
  gap: ${baseline()};
  margin-top: ${baseline(3)};
`

const errorText = css`
  margin: 0;
  color: ${errorShade(0)};
`

const buttonRow = css`
  display: flex;
  justify-content: flex-end;
  gap: ${baseline()};
  margin-top: ${baseline(3)};
`

function confirmContent(message: string, dangerMessage?: string): ReactElement {
  return (
    <>
      <p className={confirmText}>{message}</p>
      {dangerMessage && <p className={dangerText}>{dangerMessage}</p>}
    </>
  )
}

/**
 * Neutral confirmation before recalling a scene. Recalling swaps the whole
 * mixer state, so it's worth an explicit confirmation even though it isn't
 * destructive.
 */
export async function confirmRecallScene(number: number): Promise<boolean> {
  const sceneLabel = `Scene ${String(number).padStart(2, '0')}`
  const result = await showDialog<boolean | null>(
    confirmContent(
      `Recall ${sceneLabel}? This will load the saved mix and replace the controls on the console.`
    ),
    [buttonCancel, buttonOk],
    { title: 'Recall scene' }
  )
  return result === true
}

/**
 * Confirmation before toggling a scene's write-protection. Locking (protect)
 * prevents storing to the scene until it's unlocked again; unlocking removes
 * the protection. Both are reversible, but should be confirmed first.
 */
export async function confirmSetSceneProtection(
  number: number,
  protect: boolean
): Promise<boolean> {
  const sceneLabel = `Scene ${String(number).padStart(2, '0')}`
  const result = await showDialog<boolean | null>(
    confirmContent(
      protect
        ? `Lock ${sceneLabel}? This write-protects it, so it can't be stored to until you unlock it again.`
        : `Unlock ${sceneLabel}? This removes the write-protection so you can store to it.`
    ),
    [buttonCancel, buttonOk],
    { title: protect ? 'Lock scene' : 'Unlock scene' }
  )
  return result === true
}

/**
 * Scary red confirmation before storing the current mix to a scene. Storing
 * overwrites the scene's saved data and cannot be undone.
 *
 * The user must also enter the scene PIN. The pin is sent to the server, which
 * validates it against configured `scenePin` before telling the device to
 * store; it is never forwarded to the console. On a wrong PIN the dialog stays
 * open and shows an inline error so the user can retry.
 */
export function confirmStoreScene(
  number: number,
  title: string
): Promise<boolean> {
  return showModal<boolean | null>({
    title: 'Save scene',
    content: '',
    Content: ({ onClose }) => (
      <SceneStoreContent
        number={number}
        title={title}
        onClose={onClose ?? (() => {})}
      />
    ),
    showCloseButton: true,
    closeOnBackDrop: true,
  }).then(result => result === true)
}

function SceneStoreContent({
  number,
  title,
  onClose,
}: {
  number: number
  title: string
  onClose: (value: boolean | null) => void
}) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const sceneLabel = `Scene ${String(number).padStart(2, '0')}${
    title ? ` · ${title}` : ''
  }`

  useEffect(() => {
    const handler = (event: { name: string; data: unknown }) => {
      const message = event.data as ApiSceneStoreResultMessage
      setPending(false)
      if (message.success) {
        onClose(true)
        return
      }
      setError(message.message ?? 'Wrong PIN')
    }
    stateEvents.on(sceneStoreResultEvent, handler)
    return () => stateEvents.off(sceneStoreResultEvent, handler)
  }, [onClose])

  const save = () => {
    if (pending || !pin) return
    setPending(true)
    setError(null)
    sendApiMessage({ type: 'scene-store', number, pin })
  }

  return (
    <div>
      <p className={confirmText}>
        Really save the current mix to {sceneLabel}?
      </p>
      <p className={dangerText}>
        This will overwrite the scene and cannot be undone.
      </p>

      <div className={pinRow}>
        <Input
          type="password"
          value={pin}
          onChange={setPin}
          placeholder="PIN"
          disabled={pending}
          autoFocus
        />
        <Button
          transparent
          icon={iconSave}
          disabled={pending || !pin}
          onDown={save}
          title="Store scene"
        />
      </div>

      {error && <p className={errorText}>{error}</p>}

      <div className={buttonRow}>
        <Button transparent icon={iconClose} onDown={() => onClose(false)}>
          Cancel
        </Button>
        <Button danger icon={iconOk} disabled={pending || !pin} onDown={save}>
          Save
        </Button>
      </div>
    </div>
  )
}
