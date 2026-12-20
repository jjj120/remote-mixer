import { css } from '@linaria/core'
import { useState } from 'react'

import { Input } from '../forms/input'
import { Button } from '../buttons/button'
import { showDialogWithReturnValue } from '../overlays/dialog'
import { baseline, textShade } from '../styles'

const container = css`
  text-align: center;
  padding: ${baseline(2)};
  max-width: 480px;
`

const title = css`
  font-size: 1.2em;
  font-weight: bold;
  margin-bottom: ${baseline(3)};
  color: ${textShade(0)};
`

const subtitle = css`
  font-size: 0.9em;
  margin-bottom: ${baseline(4)};
  color: ${textShade(1)};
`

const input = css`
  width: 100%;
  max-width: ${baseline(48)};
  font-size: 1.1em;
  text-align: center;
`

const continueRow = css`
  display: flex;
  justify-content: center;
  margin-top: ${baseline(4)};
`

interface OperatorNameContentProps {
  onConfirm: (name: string) => void
}

function OperatorNameContent({ onConfirm }: OperatorNameContentProps) {
  const [name, setName] = useState('')
  const trimmed = name.trim()

  return (
    <div className={container}>
      <div className={title}>What's your name?</div>
      <div className={subtitle}>
        This name is shown to other connected operators so you can tell who is
        controlling the console.
      </div>
      <Input
        className={input}
        value={name}
        autoFocus
        onChange={setName}
        onKeyDown={event => {
          if (event.key === 'Enter' && trimmed) onConfirm(trimmed)
        }}
      />
      <div className={continueRow}>
        <Button disabled={!trimmed} onDown={() => onConfirm(trimmed)}>
          Continue
        </Button>
      </div>
    </div>
  )
}

export async function showOperatorNameDialog(): Promise<string | null> {
  const result = await showDialogWithReturnValue<string>(
    (onChange, close) => (
      <OperatorNameContent
        onConfirm={name => {
          onChange(name)
          close(true)
        }}
      />
    ),
    [],
    {
      showCloseButton: false,
      closeOnBackDrop: false,
      title: 'Welcome',
    }
  )
  return result ?? null
}
