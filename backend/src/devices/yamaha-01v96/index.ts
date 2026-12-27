import {
  DeviceController,
  DeviceMessageListener,
  SceneInfo,
} from '@remote-mixer/types'
import { logger } from '@remote-mixer/utils'

import { connect, sendMessage } from './connection'
import { deviceConfig } from './device-config'
import { changeName } from './names'
import {
  getChangeMessage,
  getMeterReqest,
  interpretIncomingMessage,
} from './protocol'
import { sync } from './sync'
import { formatMessage } from './message'
import { refreshDependentChannels } from './pairs-groups'
import {
  getCurrentScene,
  handleIncomingSceneMessage,
  isSceneProtected,
  recallScene,
  renameScene,
  requestSceneTitles,
  sceneList,
  setSceneListener,
  setSceneProtected,
  storeScene,
} from './scenes'

// The 01v96 sends its meters 20 times a second, we only want to use half of them
let skipNextMeterMessage = false

export default class Yamaha01v96DeviceController implements DeviceController {
  deviceConfig = deviceConfig

  constructor(private listener: DeviceMessageListener) {
    connect(message => {
      // Scene title responses and Program Changes are consumed here so they
      // never reach the (unrelated) normal parameter mapping below.
      if (handleIncomingSceneMessage(message)) return

      const internalMessage = interpretIncomingMessage(message)
      if (internalMessage && typeof internalMessage === 'object') {
        if (internalMessage.type === 'meters') {
          skipNextMeterMessage = !skipNextMeterMessage
          if (!skipNextMeterMessage) this.listener(internalMessage)
        } else {
          this.listener(internalMessage)
        }
      }

      if (internalMessage === null) {
        logger.debug('<== unhandled message', formatMessage(message))
      }
    })

    void sync()
    // Populate the scene list for (re)connecting clients.
    requestSceneTitles()

    setInterval(() => {
      sendMessage(getMeterReqest())
    }, 10000)
  }

  getScenes(): SceneInfo[] {
    return sceneList()
  }

  getCurrentScene(): number | null {
    return getCurrentScene()
  }

  requestScenes(): void {
    requestSceneTitles()
  }

  recallScene(number: number): void {
    recallScene(number)
  }

  storeScene(number: number): void {
    storeScene(number)
  }

  renameScene(number: number, title: string): void {
    renameScene(number, title)
  }

  isSceneProtected(number: number): boolean {
    return isSceneProtected(number)
  }

  setSceneProtected(number: number, protect: boolean): void {
    setSceneProtected(number, protect)
  }

  onScenesUpdated(
    listener: (scenes: SceneInfo[], currentScene: number | null) => void
  ): void {
    setSceneListener(listener)
  }

  change(category: string, id: string, property: string, value: unknown): void {
    if (property === 'name') {
      changeName(category, id, value as string)
      return
    }

    const message = getChangeMessage(category, id, property, value)
    logger.debug(
      `==> change ${category} ${id} ${property} ${String(value)} =>`,
      formatMessage(message)
    )
    if (message) sendMessage(message)

    if (
      (category === 'ch' || category === 'aux' || category === 'bus') &&
      (property === 'value' || property === 'on')
    ) {
      void refreshDependentChannels(category, id, property)
    }
  }

  sync(): void {
    logger.debug('==> synchronizing...')
    void sync()
  }
}
