import { DeviceConfiguration, SceneInfo } from './device'
import { RemoteMixerState } from './state'

export type RemoteMixerMode = 'iem' | 'full'

export interface ApiSyncDeviceMessage {
  type: 'sync-device'
}

export interface ApiSetNameMessage {
  type: 'set-name'
  name: string
}

export interface ApiChangeMessage {
  type: 'change'
  category: string
  id: string
  property: string
  value: any
}

export interface ApiSyncMessage {
  type: 'sync'
  state: RemoteMixerState
  device?: DeviceConfiguration
  mode: RemoteMixerMode
  /** The id the server assigned to this client, so it can tell itself apart from others. */
  clientId: string
  /** Present when the device supports scenes. */
  scenes?: SceneInfo[]
  /** The currently-recalled scene number, or null if unknown. */
  currentScene?: number | null
  /** Whether the server currently has contact with the physical console. */
  deviceOnline: boolean
}

export interface ApiPresenceMessage {
  type: 'presence'
  /** Every currently connected client, in connection order. */
  clients: ClientPresence[]
}

export interface ClientPresence {
  id: string
  name: string | null
  /** Timestamp (ms epoch) of the last state change made by this client. */
  lastChange: number
}

export interface ApiMetersMessage {
  type: 'meters'
  /** Partial or full state of meters */
  meters: Record<string, number>
}

export interface ApiHeartBeatMessage {
  type: 'heartbeat'
}

export interface ApiSceneRequestMessage {
  type: 'scene-request'
}

export interface ApiSceneRecallMessage {
  type: 'scene-recall'
  number: number
}

export interface ApiSceneStoreMessage {
  type: 'scene-store'
  number: number
  /** Server-side PIN gate. Never forwarded to the device / console. */
  pin: string
}

/** Response to a store attempt, sent to the requesting client only. */
export interface ApiSceneStoreResultMessage {
  type: 'scene-store-result'
  success: boolean
  /** Human-readable reason, set when success is false (e.g. wrong PIN). */
  message?: string
}

export interface ApiSceneRenameMessage {
  type: 'scene-rename'
  number: number
  title: string
}

export interface ApiSceneProtectMessage {
  type: 'scene-protect'
  number: number
  /** true = write-protect the scene, false = unlock it. */
  protect: boolean
}

export interface ApiScenesMessage {
  type: 'scenes'
  scenes: SceneInfo[]
  /** The currently-recalled scene number, or null if unknown. */
  currentScene: number | null
}

export interface ApiDeviceStatusMessage {
  type: 'device-status'
  /** Whether the server currently has contact with the physical console. */
  online: boolean
}

export type ApiInMessage =
  | ApiChangeMessage
  | ApiSyncDeviceMessage
  | ApiSetNameMessage
  | ApiSceneRequestMessage
  | ApiSceneRecallMessage
  | ApiSceneStoreMessage
  | ApiSceneRenameMessage
  | ApiSceneProtectMessage
export type ApiOutMessage =
  | ApiHeartBeatMessage
  | ApiSyncMessage
  | ApiMetersMessage
  | ApiChangeMessage
  | ApiPresenceMessage
  | ApiScenesMessage
  | ApiSceneStoreResultMessage
  | ApiDeviceStatusMessage
