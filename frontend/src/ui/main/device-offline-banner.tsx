import { css } from '@linaria/core'

import { useDeviceOnline } from '../../api/state'
import { baseline, errorShade } from '../styles'

/** Sits below modals (zOverlay) and the corner/presence overlays (zCornerOverlay). */
const zDeviceBanner = 10

const banner = css`
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  z-index: ${zDeviceBanner};
  background: ${errorShade(0)};
  color: #fff;
  padding: ${baseline(1)} ${baseline(3)};
  border-radius: 0 0 ${baseline(2)} ${baseline(2)};
  font-size: 0.9em;
  font-weight: 600;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 ${baseline()} ${baseline(2)} rgba(0, 0, 0, 0.2);
`

export const DeviceOfflineBanner = () => {
  const online = useDeviceOnline()

  if (online) return null

  return (
    <div className={banner} role="alert">
      Console offline
    </div>
  )
}
