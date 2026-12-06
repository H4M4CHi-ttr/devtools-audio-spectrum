const blocks = "░▁▂▃▄▅▆▇█";
const blockSteps = blocks.length - 1;

function checkInteger(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}.`);
  }
}

export function mountSpectrum(source, {
  parent,
  bands = 40,
  rows = 10,
  fps = 10,
} = {}) {
  checkInteger("bands", bands, 8, 48);
  checkInteger("rows", rows, 4, 16);
  checkInteger("fps", fps, 1, 30);

  const doc = parent?.ownerDocument ?? globalThis.document;
  const view = doc?.defaultView;
  if (!view || !doc.documentElement) {
    throw new TypeError("Mount the spectrum in a browser document with a root element.");
  }

  const context = source.context;
  const analyser = context.createAnalyser();
  analyser.fftSize = context.sampleRate > 96000 ? 32768 : 16384;
  analyser.minDecibels = -84;
  analyser.maxDecibels = -8;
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

  // DevTools may flatten newlines within a comment. Each graph row is its own DOM node.
  const emptyRow = ` │${blocks[0].repeat(bands)}│ `;
  const lines = Array.from({ length: rows }, () => doc.createComment(emptyRow));
  const rule = "─".repeat(bands);
  const nodes = [
    doc.createComment(` AUDIO SPECTRUM · ${analyser.minDecibels} to ${analyser.maxDecibels} dBFS `),
    doc.createComment(` ┌${rule}┐ `),
    ...lines,
    doc.createComment(` └${rule}┘ `),
    doc.createComment(` ${minHz} Hz  →  ${maxHz / 1000} kHz `),
  ];
  const group = doc.createDocumentFragment();
  group.append(...nodes);

  const host = parent ? doc.createElement("div") : null;
  if (host) {
    host.setAttribute("data-devtools-audio-spectrum", "");
    host.hidden = true;
    host.style.setProperty("display", "none", "important");
    host.append(group);
  }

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
      heights[band] = Math.round(peak * rows * blockSteps / 255);
    }

    for (let row = 0; row < rows; row++) {
      const bottom = (rows - 1 - row) * blockSteps;
      let cells = "";
      for (const height of heights) {
        const fill = Math.min(blockSteps, Math.max(0, height - bottom));
        cells += blocks[fill];
      }
      const text = ` │${cells}│ `;
      if (lines[row].data !== text) {
        lines[row].data = text;
      }
    }
  }

  // The analyser is a side branch. The caller keeps its existing path to the speakers.
  source.connect(analyser);
  try {
    if (host) {
      parent.append(host);
    } else {
      doc.insertBefore(group, doc.documentElement);
    }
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
    if (host) {
      host.remove();
    } else {
      for (const node of nodes) node.remove();
    }

    try {
      source.disconnect(analyser);
    } catch (error) {
      // An application may have disconnected the source before disposing the display.
      if (error.name !== "InvalidAccessError") throw error;
    }
  };
}
