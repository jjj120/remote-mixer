import { DeviceConfiguration } from '@remote-mixer/types'
//import { arrayRange } from '@remote-mixer/utils'

export const deviceConfig: DeviceConfiguration = {
  categories: [
    {
      key: 'ch',
      label: 'Channels',
      count: 16,
      meters: true,
      namePrefix: 'CH',
      // faderProperties: [
      //   { key: 'value', label: 'CH' },
      //   //...arrayRange(1, 8, it => ({ key: 'aux' + it, label: 'AUX' + it })),
      // ],
      additionalProperties: ['on'],
      mutedBadge: true,
    },
    // {
    //   key: 'aux',
    //   label: 'AUX',
    //   count: 8,
    //   namePrefix: 'AUX',
    //   additionalProperties: ['on'],
    // },
    // {
    //   key: 'bus',
    //   label: 'BUS',
    //   count: 8,
    //   namePrefix: 'BUS',
    //   additionalProperties: ['on'],
    // },
    {
      key: 'sum',
      label: 'Master',
      count: 1,
      namePrefix: 'SUM',
      additionalProperties: ['on'],
    },
  ],
  colors: ['', '', '', '', '#ff4040', '#ffdb29', '#7eff80'],
  scenes: true,
}
