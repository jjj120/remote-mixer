import { ApiChangeMessage, ApiMetersMessage, RemoteMixerMode } from './api'

export type DeviceChangeMessage = ApiChangeMessage
export type DeviceMetersMessage = ApiMetersMessage
export type DeviceMessage = DeviceChangeMessage | DeviceMetersMessage

export type DeviceMessageListener = (message: DeviceMessage) => void

export interface FaderProperty {
  key: string
  label: string
}

export interface DeviceConfigurationCategory {
  key: string
  label: string
  count: number
  namePrefix?: string
  meters?: boolean
  faderProperties?: FaderProperty[]
  additionalProperties?: string[]
  /**
   * Optional modes in which this category should be visible.
   * If not specified, the category is visible in all modes.
   * - 'iem': Only show in In-Ear Monitor mode
   * - 'full': Only show in Full mode
   */
  modes?: RemoteMixerMode[]
  /**
   * Show a 'MUTED' badge on strips in this category when the channel is off.
   * Defaults to off (no badge). Purely visual — no messages are sent.
   */
  mutedBadge?: boolean
}

export interface DeviceConfiguration {
  categories: DeviceConfigurationCategory[]
  colors?: boolean | string[]
  /** Whether this device exposes scene management (recall / store / titles). */
  scenes?: boolean
}

export interface SceneInfo {
  /** Scene number (1-99 on Yamaha boards; #0 and #U are read-only). */
  number: number
  title: string
  /** Whether the console reports this scene as write-protected. */
  protect?: boolean
}

export interface DeviceController {
  deviceConfig: DeviceConfiguration
  change(category: string, id: string, property: string, value: unknown): void
  sync?(): void

  // Optional scene support. Scene-capable devices (Yamaha 01v96 / 01v96-min)
  // implement these; `deviceConfig.scenes` is set to `true` alongside.
  getScenes?(): SceneInfo[]
  /** The currently-recalled scene number, or null if unknown. */
  getCurrentScene?(): number | null
  /** Ask the device to (re-)read its scene list and push an update. */
  requestScenes?(): void
  recallScene?(number: number): void
  storeScene?(number: number): void
  renameScene?(number: number, title: string): void
  /** Whether the given scene is write-protected on the console (if known). */
  isSceneProtected?(number: number): boolean
  /** Set (or clear) the write-protection of a scene on the console. */
  setSceneProtected?(number: number, protect: boolean): void
  /** Register a callback fired whenever the scene list or current scene changes. */
  onScenesUpdated?(
    listener: (scenes: SceneInfo[], currentScene: number | null) => void
  ): void
}

export interface DeviceControllerConstructor {
  new (listener: DeviceMessageListener, options?: any): DeviceController
}
