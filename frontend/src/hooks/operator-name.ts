const operatorNameStorageKey = 'remoteMixerOperatorName'

/** The permanently stored operator name, or null if none has been chosen yet. */
export function getOperatorName(): string | null {
  try {
    const name = localStorage[operatorNameStorageKey]
    if (typeof name === 'string' && name.trim()) return name
  } catch {
    // inaccessible storage, fall through to no name
  }
  return null
}

export function setOperatorName(name: string): void {
  localStorage[operatorNameStorageKey] = name
}
