import { DeviceConfiguration } from './device'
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

export interface ApiDeviceStatusMessage {
  type: 'device-status'
  /** Whether the server currently has contact with the physical console. */
  online: boolean
}

export type ApiInMessage =
  | ApiChangeMessage
  | ApiSyncDeviceMessage
  | ApiSetNameMessage
export type ApiOutMessage =
  | ApiHeartBeatMessage
  | ApiSyncMessage
  | ApiMetersMessage
  | ApiChangeMessage
  | ApiPresenceMessage
  | ApiDeviceStatusMessage
