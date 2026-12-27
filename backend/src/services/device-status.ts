/**
 * Tracks whether the physical console is still sending us messages.
 *
 * Device messages (meters and values) enter the server through a single
 * listener; every time one arrives we call `noteDeviceMessage()`. A periodic
 * `checkDeviceStatus()` compares the time since the last message against
 * `deviceOfflineTimeout` and reports transitions, so clients can be told when
 * the console goes offline (and back online) without relying on the
 * client<->server heartbeat.
 */

/** How long without a device message before we consider the console offline. */
export const deviceOfflineTimeout = 5000

let lastDeviceMessageTime = Date.now()
let deviceOnline = true

/** Called on every device message to record that the console is alive. */
export function noteDeviceMessage(): void {
  lastDeviceMessageTime = Date.now()
}

/** The current connectivity state, as last determined by `checkDeviceStatus`. */
export function getDeviceOnline(): boolean {
  return deviceOnline
}

/**
 * Re-evaluates connectivity based on the time since the last device message.
 *
 * Returns `true` (the new state differs from the previous one) exactly when
 * the status flips, so callers can broadcast a one-off status message instead
 * of re-sending the same state on every check.
 */
export function checkDeviceStatus(): boolean {
  const online = Date.now() - lastDeviceMessageTime <= deviceOfflineTimeout
  if (online === deviceOnline) return false
  deviceOnline = online
  return true
}
