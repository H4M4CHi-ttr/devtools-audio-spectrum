# DevTools Audio Spectrum

[日本語版](https://github.com/H4M4CHi-ttr/devtools-audio-spectrum/blob/main/README.ja.md) · [Live demo](https://h4m4chi-ttr.github.io/devtools-audio-spectrum/)

Inspect a website’s live audio spectrum in browser DevTools. The graph uses logarithmic frequency bands and fractional block characters. Each row is a separate HTML comment, inserted immediately before the document’s `<html>` element by default.

```html
<!doctype html>
<!-- AUDIO SPECTRUM · -84 to -8 dBFS -->
<!-- ┌────────────────┐ -->
<!-- │░░░░░▅░░░░░░░░░░│ -->
<!-- │░░░░▂█░░░░▆░░░░░│ -->
<!-- │░░░░██▃░░░█░░░░░│ -->
<!-- │░░░▄███░░▂█▅░░░░│ -->
<!-- └────────────────┘ -->
<!-- 40 Hz → 16 kHz -->
<html>
```

## Installation

```sh
npm install devtools-audio-spectrum
```

You can also install directly from [GitHub](https://github.com/H4M4CHi-ttr/devtools-audio-spectrum):

```sh
npm install github:H4M4CHi-ttr/devtools-audio-spectrum
```

## Connect a Web Audio source

Pass an existing `AudioNode`. To inspect several sounds together, pass the master gain node.

```js
import { mountSpectrum } from "devtools-audio-spectrum";

const dispose = mountSpectrum(masterGain);

// Remove the comments and analyser when you are done.
dispose();
```

In the DOM inspector, look for `AUDIO SPECTRUM` between `<!doctype html>` and `<html>`. In Firefox, enable **Show comments** in the [developer tool settings](https://firefox-source-docs.mozilla.org/devtools-user/settings/) if the rows are hidden.

### Inspect an audio or video element

```js
import { mountSpectrum } from "devtools-audio-spectrum";

const media = document.querySelector("audio"); // A video element works too.
document.querySelector("#play").addEventListener("click", async () => {
  const context = new AudioContext();
  const source = context.createMediaElementSource(media);
  source.connect(context.destination);
  mountSpectrum(source);
  await context.resume();
  await media.play();
}, { once: true });
```

Reuse the media element’s existing `MediaElementAudioSourceNode` if it already has one. For cross-origin media, the server must allow CORS and the element needs `crossorigin="anonymous"` set before loading. The library analyses the audio node you pass to it.

### Show the comment rows before playback

```js
import { createSpectrum } from "devtools-audio-spectrum";

const spectrum = createSpectrum();

// Connect once, after creating the audio context and its playback path.
spectrum.connect(masterGain);

// Call spectrum.dispose() to remove the comments and disconnect the analyser.
```

## Options

| Option | Default | Description |
| --- | --- | --- |
| `parent` | Before the document root element | Mount a hidden container within this element. |
| `bands` | `40` | Number of frequency bands (8–48). |
| `rows` | `10` | Number of graph rows (4–16). |
| `fps` | `10` | Updates per second (1–30). |

## Demo

[Open the demo](https://h4m4chi-ttr.github.io/devtools-audio-spectrum/) and inspect the DOM before playing anything. The Japanese and English interface follows your browser’s language preferences. Play **A Step Beyond Their Grasp** (その一歩を、誰も奪えない) or choose an audio file from your device. The player reads selected files locally.

To run the demo from a checkout, run `git lfs pull` to fetch the sample and then `python -m http.server 8000 --bind 127.0.0.1` from the repository root. Open `http://127.0.0.1:8000/demo.html`.

## License

The code and sample track are available under the [MIT license](./LICENSE) to the extent of the rights held by their author.
