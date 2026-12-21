import { describe, expect, it } from 'vite-plus/test'

import { normalizeTouchEvent } from './touch'

type MockTouch = { identifier: number; clientX: number; clientY: number }

function makeTouchEvent(
  changed: MockTouch[],
  target: MockTouch[]
): {
  type: string
  changedTouches: MockTouch[]
  targetTouches: MockTouch[]
} {
  return { type: 'touchmove', changedTouches: changed, targetTouches: target }
}

describe('normalizeTouchEvent', () => {
  it('selects the touch matching the given identifier', () => {
    const e = makeTouchEvent(
      [{ identifier: 1, clientX: 10, clientY: 20 }],
      [{ identifier: 1, clientX: 10, clientY: 20 }]
    )
    expect(normalizeTouchEvent(e as any, 1)).toMatchObject({
      clientX: 10,
      clientY: 20,
    })
  })

  it('ignores other concurrent touches', () => {
    const e = makeTouchEvent(
      [
        { identifier: 2, clientX: 99, clientY: 99 },
        { identifier: 1, clientX: 10, clientY: 20 },
      ],
      [
        { identifier: 1, clientX: 10, clientY: 20 },
        { identifier: 2, clientX: 99, clientY: 99 },
      ]
    )
    expect(normalizeTouchEvent(e as any, 1)).toMatchObject({
      clientX: 10,
      clientY: 20,
    })
  })

  it('falls back to the first touch when no identifier is given', () => {
    const e = makeTouchEvent([{ identifier: 5, clientX: 5, clientY: 6 }], [])
    expect(normalizeTouchEvent(e as any)).toMatchObject({
      clientX: 5,
      clientY: 6,
    })
  })

  it('uses pointer event coordinates directly', () => {
    const e = { type: 'pointermove', pointerId: 1, clientX: 3, clientY: 4 }
    expect(normalizeTouchEvent(e as any)).toMatchObject({
      clientX: 3,
      clientY: 4,
    })
  })
})
