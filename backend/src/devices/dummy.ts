import {
  DeviceChangeMessage,
  DeviceConfiguration,
  DeviceController,
  DeviceMessageListener,
  DeviceMetersMessage,
} from '@remote-mixer/types'
import { logger } from '@remote-mixer/utils'

export default class DummyDeviceController implements DeviceController {
  deviceConfig: DeviceConfiguration = {
    categories: [
      {
        key: 'ch',
        label: 'Channels',
        count: 16,
        meters: true,
        namePrefix: 'CH',
        faderProperties: [
          { key: 'value', label: 'CH' },
          { key: 'aux1', label: 'AUX1' },
          { key: 'aux2', label: 'AUX2' },
          { key: 'aux3', label: 'AUX3' },
          { key: 'aux4', label: 'AUX4' },
        ],
        modes: ['full', 'iem'],
        mutedBadge: true,
      },
      {
        key: 'aux',
        label: 'AUX',
        count: 4,
        namePrefix: 'AUX',
        modes: ['full'],
      },
      {
        key: 'sum',
        label: 'Master',
        count: 1,
        namePrefix: 'SUM',
        modes: ['full'],
      },
    ],
    colors: true,
  }

  constructor(private listener: DeviceMessageListener) {
    // Start with a stable mix of muted/unmuted channels so the "muted" badge is
    // demonstrable right away (odd channels on, even channels off). Defer to the
    // next tick so the WebSocket module is fully initialized before we emit (the
    // server/websocket may not be ready when this constructor runs).
    setTimeout(() => {
      for (let i = 1; i <= 16; i++) {
        this.listener({
          type: 'change',
          category: 'ch',
          id: String(i),
          property: 'on',
          value: i % 2 === 1,
        })
      }
    }, 0)

    setInterval(() => {
      const message: DeviceMetersMessage = {
        type: 'meters',
        meters: {},
      }
      for (let i = 1; i <= 32; i++) {
        message.meters['ch' + i] = Math.round(Math.random() * 255)
      }

      this.listener(message)
    }, 1000)

    setInterval(() => {
      const message: DeviceChangeMessage = {
        type: 'change',
        category: 'ch',
        id: String(1 + Math.round(Math.random() * 31)),
        property: 'value',
        value: Math.round(Math.random() * 255),
      }

      this.listener(message)
    }, 1000)

    // Periodically flip a channel's mute state so the "muted" badge appears and
    // disappears live while testing.
    setInterval(() => {
      this.listener({
        type: 'change',
        category: 'ch',
        id: String(1 + Math.floor(Math.random() * 16)),
        property: 'on',
        value: Math.random() < 0.5,
      })
    }, 2000)
  }

  change(category: string, id: string, property: string, value: string): void {
    logger.debug('[dummy] change', category, id, property, value)
  }
}
