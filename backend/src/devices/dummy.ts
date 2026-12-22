import {
  DeviceChangeMessage,
  DeviceConfiguration,
  DeviceController,
  DeviceMessageListener,
  DeviceMetersMessage,
} from '@remote-mixer/types'
import { logger } from '@remote-mixer/utils'

/** Options for the dummy device, mainly for simulating console connectivity. */
export interface DummyOptions {
  /**
   * Stop emitting after this many ms, simulating the console going offline.
   * Omit to emit forever (the default behaviour).
   */
  disableAfterMs?: number
  /**
   * How long (ms) to stay offline before resuming. Only meaningful together
   * with `disableAfterMs`; omit to stay offline until the server restarts.
   */
  restoreAfterMs?: number
}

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

  private listener: DeviceMessageListener
  private meterInterval: ReturnType<typeof setInterval> | undefined
  private changeInterval: ReturnType<typeof setInterval> | undefined
  private muteFlipInterval: ReturnType<typeof setInterval> | undefined

  constructor(listener: DeviceMessageListener, options: DummyOptions = {}) {
    this.listener = listener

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

    this.startEmitting()

    if (options.disableAfterMs != null) {
      setTimeout(() => {
        logger.info(
          `[dummy] simulating console offline after ${options.disableAfterMs}ms`
        )
        this.stopEmitting()

        if (options.restoreAfterMs != null) {
          setTimeout(() => {
            logger.info(
              `[dummy] simulating console back online after ${options.restoreAfterMs}ms`
            )
            this.startEmitting()
          }, options.restoreAfterMs)
        }
      }, options.disableAfterMs)
    }
  }

  private startEmitting(): void {
    this.stopEmitting()

    this.meterInterval = setInterval(() => {
      const message: DeviceMetersMessage = {
        type: 'meters',
        meters: {},
      }
      for (let i = 1; i <= 32; i++) {
        message.meters['ch' + i] = Math.round(Math.random() * 255)
      }

      this.listener(message)
    }, 1000)

    this.changeInterval = setInterval(() => {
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
    this.muteFlipInterval = setInterval(() => {
      this.listener({
        type: 'change',
        category: 'ch',
        id: String(1 + Math.floor(Math.random() * 16)),
        property: 'on',
        value: Math.random() < 0.5,
      })
    }, 2000)
  }

  private stopEmitting(): void {
    if (this.meterInterval) clearInterval(this.meterInterval)
    if (this.changeInterval) clearInterval(this.changeInterval)
    if (this.muteFlipInterval) clearInterval(this.muteFlipInterval)
    this.meterInterval = undefined
    this.changeInterval = undefined
    this.muteFlipInterval = undefined
  }

  change(category: string, id: string, property: string, value: string): void {
    logger.debug('[dummy] change', category, id, property, value)
  }
}
