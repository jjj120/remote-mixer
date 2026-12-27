import { SceneInfo } from '@remote-mixer/types'

import { sendMessage } from './connection'
import { message } from './message'
import { delay } from '../../util/time'

/*
 * Scene recall / store / title read + write for the Yamaha 01v96 (and the
 * 01v96-min, which shares this wire protocol).
 *
 * All of these use the "Function call" parameter change (dataType 0x10,
 * universal model id 0x7F) described in the Yamaha MIDI Data Format:
 *
 *   F0 43 1n 3E 7F 10 [function] [number hi] [number lo] [src hi] [src lo] F7
 *
 * - function 0x00 = SCENE RECALL  (number = scene, source = 256 edit buffer)
 * - function 0x20 = SCENE STORE   (number = scene, source = 256 edit buffer)
 * - function 0x40 = SCENE LIB TITLE (number = scene, data = 16 title bytes)
 */

const maxSceneNumber = 99

/** The single "edit buffer" source used for scene recall/store. */
const sourceEditBuffer = 256

const functionSceneRecall = 0x00
const functionSceneStore = 0x20
const functionSceneTitle = 0x40

// Write-protection is reported via the "Function call: attribute" (dataType
// 0x14, element 0x00 = SCENE LIB ATTRIBUTE). The attribute value is `protect:
// 0x0001`, normal `0x0000` (see the 01V96 v2 Owner's Manual, "MIDI Data
// Format", 2.8.3.14/15).
const dataTypeAttribute = 0x14
const functionAttribute = 0x00 // SCENE LIB ATTRIBUTE
const protectBit = 0x0001

/** Scene number -> title (16 chars, trimmed) + write-protect flag. */
interface SceneEntry {
  title: string
  protect: boolean
}
let scenes = new Map<number, SceneEntry>()
/** Currently-recalled scene number, or null if we don't know it yet. */
let currentScene: number | null = null

type SceneListener = (scenes: SceneInfo[], currentScene: number | null) => void
let sceneListener: SceneListener | null = null

/** Coalesces the burst of title responses into a single emit. */
let emitTimer: ReturnType<typeof setTimeout> | undefined

export function setSceneListener(listener: SceneListener): void {
  sceneListener = listener
}

function encodeNumber(value: number): [number, number] {
  return [value >> 7, value & 0x7f]
}

function functionCallMessage(args: {
  isRequest?: boolean
  function: number
  number: number
  data?: number[]
}): number[] {
  const [numberHigh, numberLow] = encodeNumber(args.number)
  return message({
    isRequest: args.isRequest,
    dataType: 0x10,
    element: args.function,
    parameter: numberHigh,
    channel: numberLow,
    data: args.data,
  })
}

/** Requests the write-protect attribute of a scene ("Function call: attribute"). */
function attributeMessage(number: number): number[] {
  const [numberHigh, numberLow] = encodeNumber(number)
  return message({
    isRequest: true,
    dataType: dataTypeAttribute,
    element: functionAttribute,
    parameter: numberHigh,
    channel: numberLow,
  })
}

export function sceneList(): SceneInfo[] {
  return [...scenes.entries()]
    .map(([number, entry]) => ({
      number,
      title: entry.title,
      protect: entry.protect,
    }))
    .sort((a, b) => a.number - b.number)
}

export function isSceneProtected(number: number): boolean {
  return scenes.get(number)?.protect ?? false
}

export function getCurrentScene(): number | null {
  return currentScene
}

function emitScenes(): void {
  sceneListener?.(sceneList(), currentScene)
}

function scheduleEmit(): void {
  if (emitTimer) clearTimeout(emitTimer)
  emitTimer = setTimeout(() => {
    emitTimer = undefined
    emitScenes()
  }, 100)
}

function setCurrentScene(number: number | null): void {
  if (currentScene === number) return
  currentScene = number
  emitScenes()
}

function decodeTitle(data: number[]): string {
  return data
    .map(byte => String.fromCharCode(byte))
    .join('')
    .trim()
}

/**
 * Handles a raw incoming MIDI message that belongs to the scene subsystem.
 * Returns true if the message was consumed (a Program Change, a title response
 * or a scene attribute/protect response), false if the caller should fall
 * through to normal interpretation.
 */
export function handleIncomingSceneMessage(raw: number[]): boolean {
  // Program Change (Cn pp): the console recalls a scene (hardware or external).
  // Use the default PC -> scene assignment (PC 1-99 -> scene 1-99, PC 100 ->
  // scene 0). Configured remaps are not reflected, so this is best-effort.
  if ((raw[0] & 0xf0) === 0xc0) {
    const program = raw[1]
    const scene = program === 100 ? 0 : program
    if (scene >= 0 && scene <= maxSceneNumber) setCurrentScene(scene)
    return true
  }

  // Function-call title response (universal model): F0 43 1n 3E 7F 10 40 [hi] [lo] t1..t16 F7
  if (
    (raw[2] & 0xf0) === 0x10 && // parameter change, not the request echo
    raw[4] === 0x7f &&
    raw[5] === 0x10 &&
    raw[6] === functionSceneTitle
  ) {
    const number = (raw[7] << 7) | raw[8]
    if (number >= 0 && number <= maxSceneNumber) {
      const entry = scenes.get(number) ?? { title: '', protect: false }
      entry.title = decodeTitle(raw.slice(9, -1))
      scenes.set(number, entry)
      scheduleEmit()
    }
    return true
  }

  // Function-call attribute response (write-protection): F0 43 1n 3E 7F 14 0F [hi] [lo] [ah] [al] F7
  if (
    (raw[2] & 0xf0) === 0x10 &&
    raw[4] === 0x7f &&
    raw[5] === dataTypeAttribute &&
    raw[6] === functionAttribute &&
    raw.length >= 11
  ) {
    const number = (raw[7] << 7) | raw[8]
    if (number >= 0 && number <= maxSceneNumber) {
      const attr = (raw[9] << 7) | raw[10]
      const entry = scenes.get(number) ?? { title: '', protect: false }
      entry.protect = (attr & protectBit) !== 0
      scenes.set(number, entry)
      scheduleEmit()
    }
    return true
  }

  return false
}

/** (Re-)reads the title and write-protect attribute of every scene. */
export function requestSceneTitles(): void {
  void (async () => {
    for (let number = 1; number <= maxSceneNumber; number++) {
      sendMessage(
        functionCallMessage({
          isRequest: true,
          function: functionSceneTitle,
          number,
        })
      )
      sendMessage(attributeMessage(number))
      await delay(20)
    }
  })()
}

export function recallScene(number: number): void {
  sendMessage(
    functionCallMessage({
      function: functionSceneRecall,
      number,
      data: encodeNumber(sourceEditBuffer),
    })
  )
  setCurrentScene(number)
}

export function storeScene(number: number): void {
  sendMessage(
    functionCallMessage({
      function: functionSceneStore,
      number,
      data: encodeNumber(sourceEditBuffer),
    })
  )
  // Refresh the list afterwards so any title/store side effects are reflected.
  requestSceneTitles()
}

export function renameScene(number: number, title: string): void {
  const titleBytes = Array.from({ length: 16 }, (_, i) =>
    (title[i] ?? ' ').charCodeAt(0)
  )
  sendMessage(
    functionCallMessage({
      function: functionSceneTitle,
      number,
      data: titleBytes,
    })
  )
  const entry = scenes.get(number) ?? { title: '', protect: false }
  entry.title = title.trim()
  scenes.set(number, entry)
  emitScenes()
}

/**
 * Sets/clears the write-protection of a scene by sending a "Function call:
 * attribute" change (2.8.3.14). attribute = 0x0001 protects, 0x0000 unlocks.
 */
export function setSceneProtected(number: number, protect: boolean): void {
  const [numberHigh, numberLow] = encodeNumber(number)
  sendMessage(
    message({
      isRequest: false,
      dataType: dataTypeAttribute,
      element: functionAttribute,
      parameter: numberHigh,
      channel: numberLow,
      data: protect ? [0x00, 0x01] : [0x00, 0x00],
    })
  )
  // Reflect the change locally, then re-read so we track the console's actual
  // (possibly-refused, e.g. read-only ROM scene) state.
  const entry = scenes.get(number) ?? { title: '', protect: false }
  entry.protect = protect
  scenes.set(number, entry)
  emitScenes()
  sendMessage(attributeMessage(number))
}
