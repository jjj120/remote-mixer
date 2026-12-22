import {
  ApiDeviceStatusMessage,
  ApiHeartBeatMessage,
  ApiInMessage,
  ApiScenesMessage,
  ApiSyncMessage,
} from '@remote-mixer/types'
import { assertNever, logger } from '@remote-mixer/utils'
import ws from 'ws'

import { mode, scenePin } from './config'
import { deviceController } from './device'
import { getDeviceOnline } from './device-status'
import {
  broadcastToSockets,
  sendMessageTo,
  setClientName,
  touchClient,
} from './http/websocket'
import { applyStateFromMessage, getState } from './state'

/** Validates untrusted client input before it reaches the state. */
export function isApiInMessage(message: unknown): message is ApiInMessage {
  if (typeof message !== 'object' || message === null) return false
  const { type, category, id, property, name, number, title, pin } =
    message as Record<string, unknown>

  switch (type) {
    case 'change':
      return (
        typeof category === 'string' &&
        typeof id === 'string' &&
        typeof property === 'string'
      )
    case 'set-name':
      return typeof name === 'string'
    case 'sync-device':
      return true
    case 'scene-request':
      return true
    case 'scene-recall':
      return typeof number === 'number'
    case 'scene-store':
      return typeof number === 'number' && typeof pin === 'string'
    case 'scene-rename':
      return typeof number === 'number' && typeof title === 'string'
    default:
      return false
  }
}

export function getScenesMessage(): ApiScenesMessage | null {
  if (!deviceController.getScenes || !deviceController.getCurrentScene)
    return null
  return {
    type: 'scenes',
    scenes: deviceController.getScenes(),
    currentScene: deviceController.getCurrentScene(),
  }
}

export function handleApiMessage(message: ApiInMessage, source: ws): void {
  // presence bookkeeping messages are handled before they reach the state
  if (message.type === 'set-name') {
    setClientName(source, message.name)
    return
  }

  // Scene commands are handled before the (unrelated) state application below.
  switch (message.type) {
    case 'scene-request':
      deviceController.requestScenes?.()
      return
    case 'scene-recall':
      deviceController.recallScene?.(message.number)
      return
    case 'scene-store': {
      // Server-side PIN gate. The pin is never forwarded to the device/console:
      // it only gates whether we tell it to store at all.
      if (message.pin !== scenePin) {
        logger.warn('Rejected scene store: wrong PIN')
        sendMessageTo(source, {
          type: 'scene-store-result',
          success: false,
          message: 'Wrong PIN',
        })
        return
      }
      deviceController.storeScene?.(message.number)
      sendMessageTo(source, { type: 'scene-store-result', success: true })
      return
    }
    case 'scene-rename':
      deviceController.renameScene?.(message.number, message.title)
      return
    default:
      break
  }

  if (!applyStateFromMessage(message)) return

  switch (message.type) {
    case 'change': {
      const { category, id, property, value } = message
      deviceController.change(category, id, property, value)
      broadcastToSockets(message, source)
      touchClient(source)
      break
    }
    case 'sync-device':
      deviceController.sync?.()
      break

    default:
      assertNever(message)
  }
}

export function getSyncMessage(clientId: string): ApiSyncMessage {
  const scenesMessage = getScenesMessage()
  return {
    type: 'sync',
    state: getState(),
    device: deviceController.deviceConfig,
    mode,
    clientId,
    deviceOnline: getDeviceOnline(),
    ...(scenesMessage
      ? {
          scenes: scenesMessage.scenes,
          currentScene: scenesMessage.currentScene,
        }
      : {}),
  }
}

export function getApiHeartBeatMessage(): ApiHeartBeatMessage {
  return { type: 'heartbeat' }
}

export function getDeviceStatusMessage(
  online: boolean
): ApiDeviceStatusMessage {
  return { type: 'device-status', online }
}
