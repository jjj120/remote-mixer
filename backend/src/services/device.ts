import {
  ApiScenesMessage,
  DeviceControllerConstructor,
} from '@remote-mixer/types'
import type { DeviceController } from '@remote-mixer/types'

import { device } from './config'
import { noteDeviceMessage } from './device-status'
import { broadcastToSockets } from './http/websocket'
import { applyStateFromMessage } from './state'

const deviceName = typeof device === 'object' ? device.type : device

const DeviceController: DeviceControllerConstructor = require(
  '../devices/' + deviceName
).default

export const deviceController: DeviceController = new DeviceController(
  deviceMessage => {
    noteDeviceMessage()
    if (applyStateFromMessage(deviceMessage)) {
      broadcastToSockets(deviceMessage)
    }
  },
  typeof device === 'object' ? device.options : undefined
)

// Broadcast scene list / current-scene updates to every connected client.
deviceController.onScenesUpdated?.((scenes, currentScene) => {
  const message: ApiScenesMessage = { type: 'scenes', scenes, currentScene }
  broadcastToSockets(message)
})
