import { DeviceConfigurationCategory } from '@remote-mixer/types'
import React, { useEffect, useRef, useState } from 'react'

import { getState, metersEvent, stateEvents } from '../api/state'

/** Normalized meter level at/above which a channel is considered clipping. */
export const meterClipThreshold = 0.98

export interface MeterState {
  meterRef: React.RefObject<HTMLDivElement | null>
  isClipping: boolean
}

export function useMeter(
  category: DeviceConfigurationCategory,
  id: string
): MeterState | undefined {
  const meterRef = useRef<HTMLDivElement>(null)
  const [isClipping, setIsClipping] = useState(false)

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
        setIsClipping(sanitizedValue >= meterClipThreshold)
      }
    }

    updateMeter()

    stateEvents.on(metersEvent, updateMeter)

    return () => {
      stateEvents.off(metersEvent, updateMeter)
    }
  }, [category, id])

  return category.meters ? { meterRef, isClipping } : undefined
}
