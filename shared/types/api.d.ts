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
}

export interface ApiSceneRenameMessage {
  type: 'scene-rename'
  number: number
  title: string
}

export interface ApiScenesMessage {
  type: 'scenes'
  scenes: SceneInfo[]
  /** The currently-recalled scene number, or null if unknown. */
  currentScene: number | null
}

export type ApiInMessage =
  | ApiChangeMessage
  | ApiSyncDeviceMessage
  | ApiSetNameMessage
  | ApiSceneRequestMessage
  | ApiSceneRecallMessage
  | ApiSceneStoreMessage
  | ApiSceneRenameMessage
export type ApiOutMessage =
  | ApiHeartBeatMessage
  | ApiSyncMessage
  | ApiMetersMessage
  | ApiChangeMessage
  | ApiPresenceMessage
  | ApiScenesMessage
