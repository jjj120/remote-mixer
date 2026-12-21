import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

// The module keeps module-level state, so we reset + re-import it for each test.
type DeviceStatus = typeof import('../src/services/device-status')

describe('device status', () => {
  let status: DeviceStatus

  beforeEach(async () => {
    vi.resetModules()
    vi.useRealTimers()
    vi.useFakeTimers()
    vi.setSystemTime(100000)
    status = await import('../src/services/device-status')
    status.noteDeviceMessage()
  })

  it('starts online', () => {
    expect(status.getDeviceOnline()).toBe(true)
  })

  it('stays online while messages arrive within the timeout', () => {
    status.noteDeviceMessage()
    vi.advanceTimersByTime(status.deviceOfflineTimeout - 1)

    expect(status.checkDeviceStatus()).toBe(false)
    expect(status.getDeviceOnline()).toBe(true)
  })

  it('flips to offline once no message arrives for the timeout', () => {
    vi.advanceTimersByTime(status.deviceOfflineTimeout + 1)

    expect(status.checkDeviceStatus()).toBe(true)
    expect(status.getDeviceOnline()).toBe(false)
  })

  it('reports a transition only once', () => {
    vi.advanceTimersByTime(status.deviceOfflineTimeout + 1)

    expect(status.checkDeviceStatus()).toBe(true)
    expect(status.checkDeviceStatus()).toBe(false)
  })

  it('recovers as soon as messages resume', () => {
    vi.advanceTimersByTime(status.deviceOfflineTimeout + 1)
    expect(status.checkDeviceStatus()).toBe(true)
    expect(status.getDeviceOnline()).toBe(false)

    status.noteDeviceMessage()

    expect(status.checkDeviceStatus()).toBe(true)
    expect(status.getDeviceOnline()).toBe(true)
  })
})
