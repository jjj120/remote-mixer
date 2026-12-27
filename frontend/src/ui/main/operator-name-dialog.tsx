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

const heading = css`
  font-size: 1.2em;
  font-weight: bold;
  margin-bottom: ${baseline(3)};
  color: ${textShade(0)};
`

const description = css`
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

const defaultTitle = "What's your name?"
const defaultSubtitle =
  'This name is shown to other connected operators so you can tell who is ' +
  'controlling the console.'

interface OperatorNameContentProps {
  initialName?: string
  title: string
  subtitle: string
  confirmLabel: string
  onConfirm: (name: string) => void
}

function OperatorNameContent({
  initialName,
  title,
  subtitle,
  confirmLabel,
  onConfirm,
}: OperatorNameContentProps) {
  const [name, setName] = useState(initialName ?? '')
  const trimmed = name.trim()

  return (
    <div className={container}>
      <div className={heading}>{title}</div>
      <div className={description}>{subtitle}</div>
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
          {confirmLabel}
        </Button>
      </div>
    </div>
  )
}

export interface OperatorNameDialogOptions {
  /** Pre-fill the input with this name, e.g. when editing an existing name. */
  initialName?: string
  /** Heading shown above the input. Defaults to the welcome prompt. */
  title?: string
  /** Helper text shown under the heading. */
  subtitle?: string
  /** Label for the confirm button. Defaults to 'Continue'. */
  confirmLabel?: string
  /** Title of the modal. Defaults to 'Welcome'. */
  dialogTitle?: string
  /** Whether the modal shows a close (X) button. Defaults to false. */
  showCloseButton?: boolean
  /** Whether clicking the backdrop dismisses the modal. Defaults to false. */
  closeOnBackDrop?: boolean
}

export async function showOperatorNameDialog(
  options: OperatorNameDialogOptions = {}
): Promise<string | null> {
  const {
    initialName,
    title = defaultTitle,
    subtitle = defaultSubtitle,
    confirmLabel = 'Continue',
    dialogTitle = 'Welcome',
    showCloseButton = false,
    closeOnBackDrop = false,
  } = options

  const result = await showDialogWithReturnValue<string>(
    (onChange, close) => (
      <OperatorNameContent
        initialName={initialName}
        title={title}
        subtitle={subtitle}
        confirmLabel={confirmLabel}
        onConfirm={name => {
          onChange(name)
          close(true)
        }}
      />
    ),
    [],
    {
      showCloseButton,
      closeOnBackDrop,
      title: dialogTitle,
    }
  )
  return result ?? null
}
