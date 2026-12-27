import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

const { sendMessageMock } = vi.hoisted(() => ({
  sendMessageMock: vi.fn(),
}))

// Stub the MIDI transport so setSceneProtected doesn't touch real hardware.
vi.mock('../src/devices/yamaha-01v96/connection', () => ({
  sendMessage: (message: number[]) => sendMessageMock(message),
}))

import {
  isSceneProtected,
  setSceneProtected,
} from '../src/devices/yamaha-01v96/scenes'

const hex = (bytes: number[]) =>
  bytes.map(b => b.toString(16).padStart(2, '0')).join(' ')

describe('scene write-protection (setSceneProtected)', () => {
  beforeEach(() => {
    sendMessageMock.mockClear()
  })

  it('sends a lock attribute change (attribute = 0x0001)', () => {
    setSceneProtected(5, true)
    const sent = sendMessageMock.mock.calls.map(([m]) => hex(m))
    expect(sent[0]).toBe('f0 43 10 3e 7f 14 00 00 05 00 01 f7')
  })

  it('sends an unlock attribute change and then re-reads the attribute', () => {
    setSceneProtected(5, false)
    const sent = sendMessageMock.mock.calls.map(([m]) => hex(m))
    // 2.8.3.14 attribute change (protect off -> 0x0000).
    expect(sent[0]).toBe('f0 43 10 3e 7f 14 00 00 05 00 00 f7')
    // Follow-up 2.8.3.15 attribute request to confirm the console's state.
    expect(sent[1]).toBe('f0 43 30 3e 7f 14 00 00 05 f7')
  })

  it('reflects the change in the local protect flag', () => {
    setSceneProtected(5, false)
    expect(isSceneProtected(5)).toBe(false)
  })
})
