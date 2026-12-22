import { css } from '@linaria/core'
import { PointerEvent, ReactNode, Ref, TouchEvent, useRef } from 'react'

import { NormalizedTouchEvent, normalizeTouchEvent } from '../../util/touch'
import { cx } from '../../util/styles'

const pointerEventSupport = 'PointerEvent' in window

const touchable = css`
  touch-action: none;
`

const width = css`
  width: 2.6em;
`

export type TouchEventListener = (
  e: NormalizedTouchEvent<HTMLDivElement>
) => void
export type RawEvent = PointerEvent<HTMLDivElement> | TouchEvent<HTMLDivElement>
export type RawTouchEventListener = (e: RawEvent) => void

export interface TouchableProps {
  onTouch?: TouchEventListener
  onDown?: TouchEventListener
  onUp?: TouchEventListener
  onMove?: TouchEventListener
  className?: string
  title?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Touchable({
  onTouch,
  onDown,
  onUp,
  onMove,
  className,
  children,
  title,
  ref,
}: TouchableProps) {
  // The pointerId / touch identifier currently driving this element. Each strip
  // is its own <Touchable>, so two fingers on two strips coexist; this tracks one
  // finger per strip so a finger only ever drives the strip it started on.
  const activeIdentifier = useRef<number | null>(null)

  function pointerId(e: RawEvent) {
    return (e as PointerEvent<HTMLDivElement>).pointerId
  }

  const downListener: RawTouchEventListener | undefined =
    (onTouch || onDown) &&
    (e => {
      activeIdentifier.current = pointerEventSupport
        ? pointerId(e)
        : ((e as TouchEvent<HTMLDivElement>).changedTouches?.[0]?.identifier ??
          null)
      const normalized = normalizeTouchEvent(
        e,
        activeIdentifier.current ?? undefined
      )
      if (onTouch) {
        onTouch(normalized)
      }
      if (onDown) {
        onDown(normalized)
      }
    })
  const upListener: RawTouchEventListener | undefined =
    (onTouch || onUp) &&
    (e => {
      if (activeIdentifier.current === null) {
        return
      }
      const identifier = pointerEventSupport
        ? pointerId(e)
        : activeIdentifier.current
      if (pointerEventSupport && identifier !== activeIdentifier.current) {
        return
      }
      const normalized = normalizeTouchEvent(e, identifier ?? undefined)
      if (onTouch) {
        onTouch(normalized)
      }
      if (onUp) {
        onUp(normalized)
      }
    })
  const moveListener: RawTouchEventListener | undefined =
    (onTouch || onMove) &&
    (e => {
      if (activeIdentifier.current === null) {
        return
      }
      const identifier = pointerEventSupport
        ? pointerId(e)
        : activeIdentifier.current
      if (pointerEventSupport && identifier !== activeIdentifier.current) {
        return
      }
      const normalized = normalizeTouchEvent(e, identifier ?? undefined)
      if (onTouch) {
        onTouch(normalized)
      }
      if (onMove) {
        onMove(normalized)
      }
    })

  return (
    <div
      className={cx(touchable, width, className)}
      title={title}
      ref={ref}
      onPointerDown={
        pointerEventSupport
          ? e => {
              // Capture on the strip's own root element, not the child that was
              // touched, so an optimistic re-render never releases the capture.
              ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
              if (downListener) {
                downListener(e)
              }
            }
          : undefined
      }
      onPointerUp={
        pointerEventSupport
          ? e => {
              if (upListener) {
                upListener(e)
              }
              activeIdentifier.current = null
            }
          : undefined
      }
      onPointerCancel={
        pointerEventSupport
          ? e => {
              if (activeIdentifier.current !== null) {
                onUp?.(normalizeTouchEvent(e, pointerId(e)))
              }
              activeIdentifier.current = null
            }
          : undefined
      }
      onPointerMove={pointerEventSupport ? moveListener : undefined}
      onTouchStart={!pointerEventSupport ? downListener : undefined}
      onTouchEnd={
        !pointerEventSupport
          ? e => {
              if (upListener) {
                upListener(e)
              }
              activeIdentifier.current = null
            }
          : undefined
      }
      onTouchCancel={
        !pointerEventSupport
          ? e => {
              if (activeIdentifier.current !== null) {
                onUp?.(
                  normalizeTouchEvent(e, activeIdentifier.current ?? undefined)
                )
              }
              activeIdentifier.current = null
            }
          : undefined
      }
      onTouchMove={!pointerEventSupport ? moveListener : undefined}
    >
      {children}
    </div>
  )
}
