import {
  DeviceChangeMessage,
  DeviceConfiguration,
  DeviceController,
  DeviceMessageListener,
  DeviceMetersMessage,
  SceneInfo,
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
    // Expose the scene feature so the top-right button can be tested without
    // real hardware. The list is simulated in-memory (see the methods below).
    scenes: true,
  }

  /** In-memory scene list, simulating what the console would report. */
  private scenes: SceneInfo[] = [
    { number: 1, title: 'FOH Basic' },
    { number: 2, title: 'Acoustic Set' },
    { number: 3, title: '', protect: true },
    { number: 4, title: 'Rock Night' },
    { number: 5, title: 'Jazz Quartet' },
    { number: 6, title: '' },
    { number: 7, title: 'Worship' },
    { number: 8, title: 'Solo Singer' },
    { number: 9, title: '' },
    { number: 10, title: 'DJ Set' },
    { number: 11, title: 'Full Band' },
    { number: 12, title: '', protect: true },
  ]

  /** The currently-recalled scene number (simulated). */
  private currentScene: number | null = 1

  private sceneListener:
    | ((scenes: SceneInfo[], currentScene: number | null) => void)
    | null = null

  private listener: DeviceMessageListener
  private meterInterval: ReturnType<typeof setInterval> | undefined
  private changeInterval: ReturnType<typeof setInterval> | undefined
  private muteInterval: ReturnType<typeof setInterval> | undefined

  private emitScenes(): void {
    this.sceneListener?.([...this.scenes], this.currentScene)
  }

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
    this.muteInterval = setInterval(() => {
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
    if (this.muteInterval) clearInterval(this.muteInterval)
    this.meterInterval = undefined
    this.changeInterval = undefined
    this.muteInterval = undefined
  }

  change(category: string, id: string, property: string, value: string): void {
    logger.debug('[dummy] change', category, id, property, value)
  }

  getScenes(): SceneInfo[] {
    return [...this.scenes]
  }

  getCurrentScene(): number | null {
    return this.currentScene
  }

  requestScenes(): void {
    // Simulates re-reading the console list; just push the current snapshot.
    this.emitScenes()
  }

  recallScene(number: number): void {
    this.currentScene = number
    logger.info('[dummy] recalled scene', number)
    this.emitScenes()
  }

  storeScene(number: number): void {
    // Simulate a store side-effect so there's visible feedback: if the target
    // scene has no title yet, name it after the currently-recalled scene
    // (titled scenes keep their existing title, matching the real 01v96).
    const currentTitle = this.scenes.find(
      scene => scene.number === this.currentScene
    )?.title
    const target = this.scenes.find(scene => scene.number === number)
    if (target && !target.title && currentTitle) target.title = currentTitle
    logger.info('[dummy] stored current mix into scene', number)
    this.emitScenes()
  }

  renameScene(number: number, title: string): void {
    const target = this.scenes.find(scene => scene.number === number)
    if (target) target.title = title.trim()
    logger.info('[dummy] renamed scene', number, 'to', title)
    this.emitScenes()
  }

  isSceneProtected(number: number): boolean {
    return !!this.scenes.find(scene => scene.number === number)?.protect
  }

  setSceneProtected(number: number, protect: boolean): void {
    const target = this.scenes.find(scene => scene.number === number)
    if (target) {
      target.protect = protect
      logger.info('[dummy] set scene', number, 'protect', protect)
      this.emitScenes()
    }
  }

  onScenesUpdated(
    listener: (scenes: SceneInfo[], currentScene: number | null) => void
  ): void {
    this.sceneListener = listener
  }
}
