# Yamaha 01v96

## Configuration

```js
{
  device: 'yamaha-01v96'
}
```

## Computer setup

Depending on your operating system, you might have to install a USB-MIDI driver.

## Device Setup

* Press the **DIO/SETUP** button and go to the **MIDI/HOST** tab
* In the *GENERAL* area, set the port type to *USB* or *MIDI* depending on how your 01v96 is connected to your server device
* Set both *Rx PORT* and *Tx PORT* to *1*
* Press the **MIDI** button and go to the **SETUP** tab
* Set both the *Tx* and *Rx CHANNEL* to *1*
* Set *Tx* and *Rx* in the *PARAMETER CHANGE* row to *ON*, all other options to *OFF*
* Set *Fader Resolution* to *LOW*

## Scenes

The app can list, recall, store, and rename Scenes 1-99 using the Yamaha
"Function call" system-exclusive messages (recall / store / title). This needs
*Parameter change* Tx/Rx enabled (see above) and does **not** rely on MIDI
Program Change.

The UI tracks the currently-recalled scene whenever you recall through the app.
To also detect scenes recalled directly from the console's panel, enable MIDI
*Program Change TX* in the **MIDI > SETUP** tab; the app associates PCs with the
default scene mapping (PC 1-99 &harr; Scene 1-99, PC 100 &harr; Scene 0), so a
custom remapped console won't match.

## Links

* Downloads: https://europe.yamaha.com/en/products/proaudio/mixers/01v96vcm/downloads.html
