# Yamaha 01v96

## Configuration

```js
{
  device: 'yamaha-01v96min'
}
```

## Computer setup

Depending on your operating system, you might have to install a USB-MIDI driver.

## Device Setup

- Press the **DIO/SETUP** button and go to the **MIDI/HOST** tab
- In the _GENERAL_ area, set the port type to _USB_ or _MIDI_ depending on how your 01v96 is connected to your server device
- Set both _Rx PORT_ and _Tx PORT_ to _1_
- Press the **MIDI** button and go to the **SETUP** tab
- Set both the _Tx_ and _Rx CHANNEL_ to _1_
- Set _Tx_ and _Rx_ in the _PARAMETER CHANGE_ row to _ON_, all other options to _OFF_
- Set _Fader Resolution_ to _LOW_

## Scenes

The app can list, recall, store, and rename Scenes 1-99 using the Yamaha
"Function call" system-exclusive messages (recall / store / title). This needs
_Parameter change_ Tx/Rx enabled (see above) and does **not** rely on MIDI
Program Change.

The UI tracks the currently-recalled scene whenever you recall through the app.
To also detect scenes recalled directly from the console's panel, enable MIDI
_Program Change TX_ in the **MIDI > SETUP** tab; the app associates PCs with the
default scene mapping (PC 1-99 &harr; Scene 1-99, PC 100 &harr; Scene 0), so a
custom remapped console won't match.

## Links

- Downloads: https://europe.yamaha.com/en/products/proaudio/mixers/01v96vcm/downloads.html
