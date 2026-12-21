import { PointerEvent, RefObject, TouchEvent } from 'react'
import { ensureBetween } from '@remote-mixer/utils'

export interface NormalizedTouchEvent<T extends HTMLElement = HTMLElement> {
  type: string
  clientX: number
  clientY: number
  originalEvent: PointerEvent<T> | TouchEvent<T>
}

export function normalizeTouchEvent<T extends HTMLElement = HTMLElement>(
  e: PointerEvent<T> | TouchEvent<T>,
  identifier?: number
): NormalizedTouchEvent<T> {
  if ('pointerId' in e) {
    // PointerEvent already carries that pointer's own coordinates.
    return {
      type: e.type,
      clientX: e.clientX,
      clientY: e.clientY,
      originalEvent: e,
    }
  }

  const touchEvent = e as TouchEvent<T>
  const touch = pickTouch(touchEvent, identifier)
  return {
    type: e.type,
    clientX: touch?.clientX,
    clientY: touch?.clientY,
    originalEvent: e,
  }
}

// Picks the touch that belongs to this element so a finger only ever drives the
// strip it started on, even when several fingers are touching the screen.
function pickTouch<T extends HTMLElement>(
  e: TouchEvent<T>,
  identifier?: number
) {
  if (identifier !== undefined) {
    for (const list of [e.changedTouches, e.targetTouches]) {
      for (let i = 0; i < list.length; i++) {
        if (list[i].identifier === identifier) {
          return list[i]
        }
      }
    }
  }
  return e.targetTouches?.[0] ?? e.changedTouches?.[0]
}

export interface OffsetCoordinates {
  x: number
  y: number
  xFraction: number
  yFraction: number
  width: number
  height: number
}

export function getTouchEventOffset(
  e: NormalizedTouchEvent<HTMLElement>,
  ref: RefObject<HTMLElement | null>
): OffsetCoordinates | null {
  if (!ref.current) {
    return null
  }

  const elPosition = ref.current.getBoundingClientRect()

  const { width, height } = elPosition
  const x = e.clientX - elPosition.left
  const y = e.clientY - elPosition.top
  const xFraction = x / width
  const yFraction = y / height

  return { x, y, xFraction, yFraction, width, height }
}

export function getFractionWithMargin(
  offset: OffsetCoordinates,
  margin: number
): { x: number; y: number } {
  const x = ensureBetween(
    (offset.x - margin) / (offset.width - margin * 2),
    0,
    1
  )
  const y = ensureBetween(
    (offset.y - margin) / (offset.height - margin * 2),
    0,
    1
  )
  return { x, y }
}
