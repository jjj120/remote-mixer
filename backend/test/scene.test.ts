import { describe, expect, it } from 'vite-plus/test'

import { message } from '../src/devices/yamaha-01v96/message'
import {
  handleIncomingSceneMessage,
  isSceneProtected,
} from '../src/devices/yamaha-01v96/scenes'

const hex = (bytes: number[]) =>
  bytes.map(b => b.toString(16).padStart(2, '0')).join(' ')

// Scene subsystem tests. Each case uses a distinct scene number so the module
// level scene map (which is shared across the file) can't leak between tests.

describe('scene management', () => {
  it('builds the SCENE STORE sysex to match the Yamaha spec', () => {
    // SCENE STORE scene 1, channel = 256 (single data item / edit buffer).
    const store = message({
      isRequest: false,
      dataType: 0x10,
      element: 0x20, // SCENE STORE
      parameter: 0, // number high (1)
      channel: 1, // number low (1)
      data: [2, 0], // channel/source = 256
    })
    expect(hex(store)).toBe('f0 43 10 3e 7f 10 20 00 01 02 00 f7')
  })

  it('builds the scene attribute request bytes (2.8.3.15)', () => {
    const req = message({
      isRequest: true, // 3n parameter request
      dataType: 0x14, // Function call: attribute
      element: 0x00, // SCENE LIB ATTRIBUTE
      parameter: 0, // scene 5 -> number high 0
      channel: 5, // scene 5 -> number low 5
    })
    expect(hex(req)).toBe('f0 43 30 3e 7f 14 00 00 05 f7')
  })

  it('detects a write-protected scene from the attribute response (protect 0x0001)', () => {
    const resp = message({
      isRequest: false, // 1n parameter change
      dataType: 0x14,
      element: 0x00,
      parameter: 0,
      channel: 5,
      data: [0x00, 0x01],
    })
    expect(hex(resp)).toBe('f0 43 10 3e 7f 14 00 00 05 00 01 f7')
    expect(handleIncomingSceneMessage(resp)).toBe(true)
    expect(isSceneProtected(5)).toBe(true)
  })

  it('treats a normal attribute (0x0000) as not protected', () => {
    const resp = message({
      isRequest: false,
      dataType: 0x14,
      element: 0x00,
      parameter: 0,
      channel: 6,
      data: [0x00, 0x00],
    })
    expect(handleIncomingSceneMessage(resp)).toBe(true)
    expect(isSceneProtected(6)).toBe(false)
  })

  it('keeps the protect flag when a title update arrives for the same scene', () => {
    const attribute = message({
      isRequest: false,
      dataType: 0x14,
      element: 0x00,
      parameter: 0,
      channel: 7,
      data: [0x00, 0x01],
    })
    expect(handleIncomingSceneMessage(attribute)).toBe(true)
    expect(isSceneProtected(7)).toBe(true)

    const title = message({
      isRequest: false,
      dataType: 0x10,
      element: 0x40, // SCENE LIB TITLE
      parameter: 0,
      channel: 7,
      data: [
        0x61, 0x62, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x6b, 0x6c,
        0x6d, 0x6e, 0x6f, 0x70,
      ],
    })
    expect(handleIncomingSceneMessage(title)).toBe(true)
    expect(isSceneProtected(7)).toBe(true)
  })
})
