import { css } from '@linaria/core'
import { SceneInfo } from '@remote-mixer/types'
import { useEffect, useState } from 'react'

import { sendApiMessage } from '../../api/api-wrapper'
import { useScenes } from '../../api/state'
import { Icon } from '../icons/icon'
import {
  iconLock,
  iconRename,
  iconRecall,
  iconSave,
  iconSync,
  iconUnlock,
} from '../icons'
import { showModal } from '../overlays/modal'
import { baseline, primaryShade, textShade, iconShade } from '../styles'
import { Button } from '../buttons/button'

import {
  confirmRecallScene,
  confirmSetSceneProtection,
  confirmStoreScene,
} from './scene-confirm-dialog'

const dialogBody = css`
  min-width: ${baseline(136)};
  max-width: 90vw;
`

const saveCurrentRow = css`
  display: flex;
  align-items: center;
  gap: ${baseline(2)};
  margin-bottom: ${baseline(3)};
`

const sceneList = css`
  max-height: 60vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: ${baseline(0.5)};
`

const sceneRow = css`
  display: flex;
  align-items: center;
  gap: ${baseline(2)};
  padding: ${baseline(1)} ${baseline(2)};
  border: 1px solid ${iconShade(2)};
`

const sceneRowCurrent = css`
  border: 1px solid ${primaryShade(0)};
`

const sceneNumber = css`
  flex: 0 0 ${baseline(8)};
  font-weight: bold;
  color: ${textShade(0)};
`

const sceneTitle = css`
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${textShade(0)};
`

const sceneTitleEmpty = css`
  color: ${iconShade(2)};
`

const sceneLock = css`
  display: inline-flex;
  align-items: center;
  margin-left: ${baseline(1)};
  vertical-align: middle;
  position: relative;
  top: ${baseline(-0.5)};
  opacity: 0.7;
`

const actions = css`
  display: flex;
  align-items: center;
  gap: ${baseline()};
  flex: 0 0 auto;
`

const renameForm = css`
  display: flex;
  flex: 1 1 auto;
  gap: ${baseline(1)};
  align-items: center;
`

const renameInput = css`
  flex: 1 1 auto;
  min-width: 0;
  color: ${textShade(0)};
  background: ${iconShade(3)};
  border: 1px solid ${iconShade(2)};
  padding: ${baseline(0.5)} ${baseline(1)};
`

const emptyText = css`
  color: ${iconShade(2)};
  padding: ${baseline(2)} 0;
  text-align: center;
`

function SceneRow({
  scene,
  current,
  onRecall,
  onStore,
  onRename,
  onToggleProtect,
}: {
  scene: SceneInfo
  current: boolean
  onRecall: () => void
  onStore: () => void
  onRename: (title: string) => void
  onToggleProtect: (protect: boolean) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(scene.title)

  // #0 / #U are read-only, and write-protected scenes can't be stored either.
  const isStorable = scene.number >= 1 && !scene.protect

  return (
    <div className={`${sceneRow}${current ? ` ${sceneRowCurrent}` : ''}`}>
      <div className={sceneNumber}>{String(scene.number).padStart(2, '0')}</div>

      {editing ? (
        <div className={renameForm}>
          <input
            className={renameInput}
            value={draft}
            maxLength={16}
            autoFocus
            onChange={e => setDraft(e.target.value)}
          />
          <Button
            transparent
            icon={iconSave}
            onDown={() => {
              setEditing(false)
              onRename(draft)
            }}
          />
          <Button
            transparent
            icon={iconSync}
            onDown={() => setEditing(false)}
          />
        </div>
      ) : (
        <div
          className={`${sceneTitle}${scene.title ? '' : ` ${sceneTitleEmpty}`}`}
        >
          <span>{scene.title || '—'}</span>
          {scene.protect && (
            <span
              className={sceneLock}
              title="Write-protected (cannot be stored)"
            >
              <Icon icon={iconLock} inline size={3.5} />
            </span>
          )}
        </div>
      )}

      {!editing && (
        <div className={actions}>
          <Button
            transparent
            icon={iconRecall}
            title="Recall"
            onDown={onRecall}
          />
          {isStorable && (
            <Button
              transparent
              icon={iconSave}
              title="Save mix here"
              onDown={onStore}
            />
          )}
          <Button
            transparent
            icon={scene.protect ? iconUnlock : iconLock}
            title={
              scene.protect
                ? 'Unlock (remove write-protection)'
                : 'Lock (write-protect)'
            }
            onDown={() => onToggleProtect(!scene.protect)}
          />
          <Button
            transparent
            icon={iconRename}
            title="Rename"
            onDown={() => {
              setDraft(scene.title)
              setEditing(true)
            }}
          />
        </div>
      )}
    </div>
  )
}

function SceneDialogContent() {
  const { scenes, currentScene } = useScenes()

  // Ask the server for a fresh scene list whenever the dialog opens.
  useEffect(() => {
    sendApiMessage({ type: 'scene-request' })
  }, [])

  const currentSceneInfo =
    currentScene === null
      ? undefined
      : scenes.find(scene => scene.number === currentScene)

  const recall = async (number: number) => {
    if (await confirmRecallScene(number)) {
      sendApiMessage({ type: 'scene-recall', number })
    }
  }

  const store = (number: number) => {
    const title = scenes.find(scene => scene.number === number)?.title ?? ''
    // The store dialog collects the PIN and sends the store message itself
    // (see confirmStoreScene), so it can show a wrong-PIN error inline.
    void confirmStoreScene(number, title)
  }

  const rename = (number: number, title: string) => {
    sendApiMessage({ type: 'scene-rename', number, title })
  }

  const setProtection = (number: number, protect: boolean) => {
    void (async () => {
      if (await confirmSetSceneProtection(number, protect)) {
        sendApiMessage({ type: 'scene-protect', number, protect })
      }
    })()
  }

  return (
    <div className={dialogBody}>
      <div className={saveCurrentRow}>
        <Button
          block
          icon={iconSave}
          disabled={
            currentScene === null ||
            currentScene < 1 ||
            currentSceneInfo?.protect
          }
          onDown={() => {
            if (currentScene !== null && currentScene >= 1) store(currentScene)
          }}
        >
          Save to current scene
          {currentScene !== null
            ? ` (${String(currentScene).padStart(2, '0')})`
            : ''}
        </Button>
        {currentSceneInfo?.protect && (
          <div className={emptyText}>
            Current scene is write-protected and cannot be stored.
          </div>
        )}
      </div>

      <div className={sceneList}>
        {scenes.length === 0 ? (
          <div className={emptyText}>Reading scenes…</div>
        ) : (
          scenes.map(scene => (
            <SceneRow
              key={scene.number}
              scene={scene}
              current={scene.number === currentScene}
              onRecall={() => void recall(scene.number)}
              onStore={() => store(scene.number)}
              onRename={title => rename(scene.number, title)}
              onToggleProtect={next => setProtection(scene.number, next)}
            />
          ))
        )}
      </div>

      {currentSceneInfo?.title && (
        <div className={emptyText}>
          Current scene: {String(currentScene).padStart(2, '0')} ·{' '}
          {currentSceneInfo.title}
        </div>
      )}
    </div>
  )
}

export function showSceneDialog(): void {
  void showModal<boolean>({
    title: 'Scenes',
    content: '',
    Content: SceneDialogContent,
    showCloseButton: true,
    closeOnBackDrop: true,
  })
}
