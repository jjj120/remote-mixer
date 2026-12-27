import { css } from '@linaria/core'
import { StateCategoryEntry } from '@remote-mixer/types'

import { sendApiMessage } from '../api/api-wrapper'
import {
  useDeviceCategory,
  useDeviceConfiguration,
  useEntryState,
  useEffectiveRemoteMixerMode,
} from '../api/state'
import { useEntryColor } from '../hooks/entry-color'
import { useMeter, useMeterDb } from '../hooks/meter'
import { Button } from '../ui/buttons/button'
import { Entry } from '../ui/containers/entry'
import { Fader } from '../ui/controls/fader/fader'
import { iconDetails } from '../ui/icons'
import { Icon } from '../ui/icons/icon'
import { baseline, warnShade } from '../ui/styles'

import {
  value_to_db,
  db_to_value,
  db_to_string,
} from '../util/volume-converter'

import { showEntryDialog } from './entry-dialog/entry-dialog'

const onOffGroup = css`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
`

const mutedBadge = css`
  position: absolute;
  top: calc(100% + ${baseline(0.5)});
  /* align the badge with the button's box (the button carries a 1-unit left
     margin, so inset the badge by the same amount) */
  left: ${baseline()};
  right: 0;
  /* the badge sits over the fader below, so lift it onto a higher layer */
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${baseline(0.5)} 0;
  box-sizing: border-box;
  background: ${warnShade(0)};
  /* The amber badge is a bright warn accent on both themes, so it needs a
     dark text to stay readable in dark mode (textShade(0) turns light-grey
     there and would be washed out on amber). */
  color: #000;
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  pointer-events: none;
`

export interface EntryControlProps {
  category: string
  id: string
  property?: string
}

export function EntryControl({
  category,
  id,
  property = 'value',
}: EntryControlProps) {
  const state = useEntryState(category, id) ?? ({} as StateCategoryEntry)
  const categoryInfo = useDeviceCategory(category)
  const configuration = useDeviceConfiguration()
  const effectiveMode = useEffectiveRemoteMixerMode()

  function change(changedProperty: string, value: unknown) {
    sendApiMessage({
      type: 'change',
      category,
      id,
      property: changedProperty,
      value,
    })
  }

  const { meterRef, isClipping } = useMeter(categoryInfo, id) ?? {}
  const color = useEntryColor(id, state, configuration.colors)

  // Only surface the muted badge when there is actual signal on the channel.
  // "No signal" is treated as below the threshold, so a silent muted channel
  // does not show the MUTED badge.
  const meterDb = useMeterDb(categoryInfo, id)
  const hasSignal = meterDb !== undefined && meterDb > -10

  return (
    <Entry inactive={!state.on}>
      {effectiveMode !== 'iem' && (
        <div className={onOffGroup}>
          <Button onDown={() => change('on', !state.on)} active={state.on}>
            {state.on ? 'ON' : 'OFF'}
          </Button>
          {!state.on && categoryInfo.mutedBadge && hasSignal && (
            <span className={mutedBadge}>MUTED</span>
          )}
        </div>
      )}
      <Fader
        value={state[property] ?? 0}
        onChange={value => change(property, value)}
        max={255}
        step={1}
        label={(categoryInfo.namePrefix ?? '') + id}
        subLabel={state.name}
        color={color}
        meterRef={meterRef}
        isClipping={isClipping}
      />
      <Button
        onDown={() => change(property, db_to_value(0))}
        active={(value_to_db(state[property] ?? 0) ?? 0) === 0}
      >
        {db_to_string(value_to_db(state[property] ?? 0) ?? 0, 5)}
      </Button>
      {effectiveMode !== 'iem' && (
        <Icon
          icon={iconDetails}
          hoverable
          padding
          onClick={() => showEntryDialog({ category, id })}
        />
      )}
    </Entry>
  )
}
