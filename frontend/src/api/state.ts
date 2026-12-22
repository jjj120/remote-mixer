import { StateManager } from '@remote-mixer/controls'
import {
  ApiOutMessage,
  ClientPresence,
  DeviceConfiguration,
  DeviceConfigurationCategory,
  RemoteMixerMode,
  RemoteMixerState,
  SceneInfo,
  StateCategoryEntry,
} from '@remote-mixer/types'
import { assertNever } from '@remote-mixer/utils'
import Emittery from 'emittery'
import { useCallback, useSyncExternalStore } from 'react'

import {
  IemSendSelection,
  getIemSendSelection,
  setIemSendSelection,
} from '../hooks/settings'

const stateManager = new StateManager()
let deviceConfiguration: DeviceConfiguration
const deviceConfigurationMap = new Map<string, DeviceConfigurationCategory>()
let remoteMixerMode: RemoteMixerMode = 'full'
let iemSendSelection: IemSendSelection | null = getIemSendSelection()
/** The id the server assigned to this client (set on the first sync). */
let selfClientId: string | null = null
/** The current roster of connected clients, including this one. */
let presenceClients: ClientPresence[] = []
/** Whether the server currently has contact with the physical console. */
let deviceOnline = true
/** The current scene list, populated when the device supports scenes. */
let scenes: SceneInfo[] = []
/** The currently-recalled scene number (null until known). */
let currentScene: number | null = null

export const stateEvents = new Emittery()

export const metersEvent = 'meters'
export const syncEvent = 'sync'
export const scenesEvent = 'scenes'
export const iemSendEvent = 'iemSend'
export const bypassIemModeEvent = 'bypassIemMode'
export const presenceEvent = 'presence'
export const deviceStatusEvent = 'deviceStatus'
export const sceneStoreResultEvent = 'sceneStoreResult'

let bypassIemMode =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  new URLSearchParams(window.location.search).get('bypassIemMode') === 'true'

export function getState(): RemoteMixerState {
  return stateManager.state
}

export function handleApiMessage(message: ApiOutMessage): void {
  stateManager.handleMessage(message)

  switch (message.type) {
    case 'sync':
      if (message.device) {
        deviceConfiguration = message.device
        deviceConfigurationMap.clear()
        message.device.categories.forEach(category =>
          deviceConfigurationMap.set(category.key, category)
        )
      }
      if (message.mode) {
        remoteMixerMode = message.mode
      }
      if (message.scenes) {
        scenes = message.scenes
      }
      if (message.currentScene !== undefined) {
        currentScene = message.currentScene
      }
      selfClientId = message.clientId ?? null
      deviceOnline = message.deviceOnline
      void stateEvents.emit(syncEvent)
      void stateEvents.emit(scenesEvent)
      void stateEvents.emit(presenceEvent)
      break

    case 'meters':
      void stateEvents.emit(metersEvent)
      break

    case 'device-status':
      deviceOnline = message.online
      void stateEvents.emit(deviceStatusEvent)
      break

    case 'scenes':
      scenes = message.scenes
      currentScene = message.currentScene
      void stateEvents.emit(scenesEvent)
      break

    case 'change':
      void stateEvents.emit(message.category + message.id)
      break

    case 'presence':
      presenceClients = message.clients
      void stateEvents.emit(presenceEvent)
      break

    case 'scene-store-result':
      void stateEvents.emit(sceneStoreResultEvent, message)
      break

    case 'heartbeat':
      break // handled further up

    default:
      assertNever(message)
  }
}

function subscribeTo(event: string) {
  return (callback: () => void) => {
    stateEvents.on(event, callback)
    return () => {
      stateEvents.off(event, callback)
    }
  }
}

const subscribeToSync = subscribeTo(syncEvent)
const subscribeToScenes = subscribeTo(scenesEvent)
const subscribeToIemSend = subscribeTo(iemSendEvent)
const subscribeToBypassIemMode = subscribeTo(bypassIemModeEvent)
const subscribeToPresence = subscribeTo(presenceEvent)
const subscribeToDeviceStatus = subscribeTo(deviceStatusEvent)

const getDeviceConfiguration = () => deviceConfiguration
const getRemoteMixerMode = () => remoteMixerMode
const getIemSend = () => iemSendSelection
const getBypassIemMode = () => bypassIemMode
const getSelfClientId = () => selfClientId
const getPresenceClients = () => presenceClients
const getDeviceOnline = () => deviceOnline
const getScenes = () => scenes
const getCurrentScene = () => currentScene

/** The state object is replaced on every sync, but not on changes. */
export function useSyncedState(): RemoteMixerState {
  return useSyncExternalStore(subscribeToSync, getState)
}

export function useDeviceConfiguration(): DeviceConfiguration {
  const configuration = useSyncExternalStore(
    subscribeToSync,
    getDeviceConfiguration
  )
  if (!configuration)
    throw new Error('deviceConfiguration accessed before it was set!')
  return configuration
}

export function useRemoteMixerMode(): RemoteMixerMode {
  return useSyncExternalStore(subscribeToSync, getRemoteMixerMode)
}

export function useDeviceCategory(key: string): DeviceConfigurationCategory {
  const category = useSyncExternalStore(subscribeToSync, () =>
    deviceConfigurationMap.get(key)
  )
  if (!category)
    throw new Error(
      'deviceConfiguration accessed before it was set or category not defined!'
    )
  return category
}

export function useEntryState(
  category: string,
  id: string
): StateCategoryEntry | undefined {
  const eventName = category + id
  const subscribe = useCallback(
    (callback: () => void) => subscribeTo(eventName)(callback),
    [eventName]
  )
  return useSyncExternalStore(
    subscribe,
    () => stateManager.state.categories[category]?.[id]
  )
}

export function useIemSendSelection(): IemSendSelection | null {
  return useSyncExternalStore(subscribeToIemSend, getIemSend)
}

export function updateIemSendSelection(send: IemSendSelection): void {
  iemSendSelection = send
  setIemSendSelection(send)
  void stateEvents.emit(iemSendEvent)
}

export function useBypassIemMode(): boolean {
  return useSyncExternalStore(subscribeToBypassIemMode, getBypassIemMode)
}

export interface ClientPresenceState {
  selfId: string | null
  clients: ClientPresence[]
}

export function usePresence(): ClientPresenceState {
  const selfId = useSyncExternalStore(subscribeToPresence, getSelfClientId)
  const clients = useSyncExternalStore(subscribeToPresence, getPresenceClients)
  return { selfId, clients }
}

export function useDeviceOnline(): boolean {
  return useSyncExternalStore(subscribeToDeviceStatus, getDeviceOnline)
}

export interface ScenesState {
  scenes: SceneInfo[]
  currentScene: number | null
}

export function useScenes(): ScenesState {
  const scenes = useSyncExternalStore(subscribeToScenes, getScenes)
  const currentScene = useSyncExternalStore(subscribeToScenes, getCurrentScene)
  return { scenes, currentScene }
}

export function useEffectiveRemoteMixerMode(): RemoteMixerMode {
  const mode = useRemoteMixerMode()
  const bypassIemMode = useBypassIemMode()
  return bypassIemMode ? 'full' : mode
}

export function toggleBypassIemMode(): void {
  bypassIemMode = !bypassIemMode
  void stateEvents.emit(bypassIemModeEvent)
}
