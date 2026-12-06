function checkInteger(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}.`);
  }
}

export function mountSpectrum(source, {
  parent = globalThis.document?.body,
  bands = 32,
  rows = 8,
  fps = 10,
} = {}) {
  checkInteger("bands", bands, 8, 48);
  checkInteger("rows", rows, 4, 16);
  checkInteger("fps", fps, 1, 30);

  const doc = parent?.ownerDocument;
  const view = doc?.defaultView;
  if (!view) {
    throw new TypeError("Mount the spectrum in a browser document after its body exists, or pass a parent element.");
  }

  const context = source.context;
  const analyser = context.createAnalyser();
  analyser.fftSize = context.sampleRate > 96000 ? 32768 : 16384;
  analyser.minDecibels = -90;
  analyser.maxDecibels = -20;
  analyser.smoothingTimeConstant = 0.65;

  const frequencyData = new Uint8Array(analyser.frequencyBinCount);
  const heights = new Uint8Array(bands);
  const minHz = 40;
  const maxHz = Math.min(16000, context.sampleRate / 2);
  const binHz = context.sampleRate / analyser.fftSize;
  const edges = Array.from({ length: bands + 1 }, (_, i) => {
    const hz = minHz * (maxHz / minHz) ** (i / bands);
    return Math.min(frequencyData.length, Math.ceil(hz / binHz));
  });

  const host = doc.createElement("div");
  host.setAttribute("data-devtools-audio-spectrum", "");
  host.hidden = true;
  host.style.setProperty("display", "none", "important");
  const empty = ".".repeat(bands);
  // DevTools may flatten newlines within a comment. Each graph row is its own DOM node.
  const lines = Array.from({ length: rows }, () => doc.createComment(` |${empty}| `));
  host.append(
    doc.createComment(` Audio spectrum (${analyser.minDecibels} to ${analyser.maxDecibels} dBFS) `),
    ...lines,
    doc.createComment(` ${minHz} Hz → ${maxHz / 1000} kHz `),
  );

  function render() {
    if (context.state === "running") {
      analyser.getByteFrequencyData(frequencyData);
    } else {
      frequencyData.fill(0);
    }

    for (let band = 0; band < bands; band++) {
      let peak = 0;
      const end = Math.max(edges[band] + 1, edges[band + 1]);
      for (let bin = edges[band]; bin < end; bin++) {
        peak = Math.max(peak, frequencyData[bin]);
      }
      heights[band] = Math.round(peak * rows / 255);
    }

    for (let row = 0; row < rows; row++) {
      let cells = "";
      for (const height of heights) {
        cells += height >= rows - row ? "#" : ".";
      }
      const text = ` |${cells}| `;
      if (lines[row].data !== text) {
        lines[row].data = text;
      }
    }
  }

  // The analyser is a side branch. The caller keeps its existing path to the speakers.
  source.connect(analyser);
  try {
    parent.append(host);
  } catch (error) {
    source.disconnect(analyser);
    throw error;
  }

  const timer = view.setInterval(render, 1000 / fps);
  let disposed = false;

  return function dispose() {
    if (disposed) return;
    disposed = true;
    view.clearInterval(timer);
    host.remove();
    try {
      source.disconnect(analyser);
    } catch (error) {
      // An application may have disconnected the source before disposing the display.
      if (error.name !== "InvalidAccessError") throw error;
    }
  };
}
