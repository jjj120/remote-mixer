import { css } from '@linaria/core'
import { ReactElement } from 'react'

import { showDialog } from '../overlays/dialog'
import { buttonCancel, buttonOk, buttonDanger } from '../overlays/buttons'
import { baseline, errorShade, textShade } from '../styles'

const confirmText = css`
  margin: 0;
  color: ${textShade(0)};
`

const dangerText = css`
  margin-top: ${baseline(2)};
  color: ${errorShade(0)};
  font-weight: bold;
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
 * Scary red confirmation before storing the current mix to a scene. Storing
 * overwrites the scene's saved data and cannot be undone.
 */
export async function confirmStoreScene(
  number: number,
  title: string
): Promise<boolean> {
  const sceneLabel = `Scene ${String(number).padStart(2, '0')}${
    title ? ` · ${title}` : ''
  }`
  const result = await showDialog<boolean | null>(
    confirmContent(
      `Really save the current mix to ${sceneLabel}?`,
      'This will overwrite the scene and cannot be undone.'
    ),
    [buttonCancel, buttonDanger],
    {
      title: 'Save scene',
    }
  )
  return result === true
}
