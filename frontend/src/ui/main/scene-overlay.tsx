import { css } from '@linaria/core'

import { useDeviceConfiguration } from '../../api/state'
import { iconScenes } from '../icons'
import { Icon } from '../icons/icon'
import { zCornerOverlay, baseline } from '../styles'

import { showSceneDialog } from './scene-dialog'

const sceneOverlay = css`
  position: absolute;
  z-index: ${zCornerOverlay};
  top: 0;
  right: 0;
`

const cornerIcon = css`
  padding: ${baseline(2)};
`

/**
 * A top-right corner button that opens the scene dialog. Rendered only for
 * devices that advertise scene support (`deviceConfig.scenes`).
 */
export function SceneOverlay() {
  const { scenes } = useDeviceConfiguration()
  if (!scenes) return null

  return (
    <div className={sceneOverlay}>
      <div title="Scenes">
        <Icon
          className={cornerIcon}
          icon={iconScenes}
          hoverable
          onClick={() => showSceneDialog()}
        />
      </div>
    </div>
  )
}
