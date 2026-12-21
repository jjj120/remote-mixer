import { css } from '@linaria/core'
import { ReactNode } from 'react'

import { cx } from '../../util/styles'
import { centeredText } from '../css/basic-styles'
import { baseline, textShade, warnShade } from '../styles'

const entry = css`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: ${baseline(2)} 0;
`

const entryContent = css`
  display: flex;
  flex-direction: column;
  align-items: center;
`

const entryInactive = css`
  opacity: 0.6;
`

const mutedBadge = css`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  padding: ${baseline(0.5)} ${baseline(1)};
  background: ${warnShade(0)};
  color: ${textShade(0)};
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border-radius: ${baseline(0.5)};
  line-height: 1;
  pointer-events: none;
  white-space: nowrap;
`

export interface EntryProps {
  inactive?: boolean
  badgeEnabled?: boolean
  className?: string
  children: ReactNode
}

export function Entry({
  children,
  inactive,
  badgeEnabled,
  className,
}: EntryProps) {
  return (
    <div className={cx(entry, className)}>
      <div
        className={cx(entryContent, centeredText, inactive && entryInactive)}
      >
        {children}
      </div>
      {inactive && badgeEnabled && <span className={mutedBadge}>MUTED</span>}
    </div>
  )
}
