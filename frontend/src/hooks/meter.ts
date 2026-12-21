import { DeviceConfigurationCategory } from '@remote-mixer/types'
import React, { useEffect, useRef, useSyncExternalStore } from 'react'

import { getState, metersEvent, stateEvents } from '../api/state'
import { value_to_db } from '../util/volume-converter'

const subscribeToMeters = (callback: () => void) => {
  stateEvents.on(metersEvent, callback)
  return () => {
    stateEvents.off(metersEvent, callback)
  }
}

export function useMeter(
  category: DeviceConfigurationCategory,
  id: string
): React.RefObject<HTMLDivElement | null> | undefined {
  const meterRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!category.meters) return () => {}

    let oldValue: number

    const updateMeter = () => {
      if (!meterRef.current) return
      const value = getState().meters[category.key + id]
      if (value !== oldValue && value !== undefined) {
        oldValue = value
        const sanitizedValue = Math.max(Math.min(value / 255, 1), 0)
        meterRef.current.style.transform = `scaleY(${sanitizedValue})`
      }
    }

    updateMeter()

    stateEvents.on(metersEvent, updateMeter)

    return () => {
      stateEvents.off(metersEvent, updateMeter)
    }
  }, [category, id])

  return category.meters ? meterRef : undefined
}

/**
 * Returns the current meter level for an entry converted to dB, or `undefined`
 * if no meter has been reported yet. Subscribes to meter updates so the value
 * stays reactive (e.g. to gate the muted badge on the live signal level).
 */
export function useMeterDb(
  category: DeviceConfigurationCategory,
  id: string
): number | undefined {
  return useSyncExternalStore(subscribeToMeters, () => {
    const value = getState().meters[category.key + id]
    return value === undefined ? undefined : value_to_db(value)
  })
}
