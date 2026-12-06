const blocks = "░▁▂▃▄▅▆▇█";
const blockSteps = blocks.length - 1;
const minDecibels = -84;
const maxDecibels = -8;
const minHz = 40;
const upperLimitHz = 16000;

function checkInteger(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}.`);
  }
}

function axisLabel(maxHz) {
  return ` ${minHz} Hz  →  ${maxHz / 1000} kHz `;
}

export function createSpectrum({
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

  // DevTools may flatten newlines within a comment. Each graph row is its own DOM node.
  const emptyRow = ` │${blocks[0].repeat(bands)}│ `;
  const lines = Array.from({ length: rows }, () => doc.createComment(emptyRow));
  const rule = "─".repeat(bands);
  const axis = doc.createComment(axisLabel(upperLimitHz));
  const nodes = [
    doc.createComment(` AUDIO SPECTRUM · ${minDecibels} to ${maxDecibels} dBFS `),
    doc.createComment(` ┌${rule}┐ `),
    ...lines,
    doc.createComment(` └${rule}┘ `),
    axis,
  ];
  const group = doc.createDocumentFragment();
  group.append(...nodes);

  const host = parent ? doc.createElement("div") : null;
  if (host) {
    host.setAttribute("data-devtools-audio-spectrum", "");
    host.hidden = true;
    host.style.setProperty("display", "none", "important");
    host.append(group);
    parent.append(host);
  } else {
    doc.insertBefore(group, doc.documentElement);
  }

  let disconnect;
  let disposed = false;

  function connect(source) {
    if (disposed || disconnect) {
      throw new Error("The spectrum has already been connected or disposed.");
    }

    const context = source.context;
    const analyser = context.createAnalyser();
    analyser.fftSize = context.sampleRate > 96000 ? 32768 : 16384;
    analyser.minDecibels = minDecibels;
    analyser.maxDecibels = maxDecibels;
    analyser.smoothingTimeConstant = 0.65;

    const frequencyData = new Uint8Array(analyser.frequencyBinCount);
    const heights = new Uint8Array(bands);
    const maxHz = Math.min(upperLimitHz, context.sampleRate / 2);
    const binHz = context.sampleRate / analyser.fftSize;
    const edges = Array.from({ length: bands + 1 }, (_, i) => {
      const hz = minHz * (maxHz / minHz) ** (i / bands);
      return Math.min(frequencyData.length, Math.ceil(hz / binHz));
    });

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

    // Keep the analyser on a side branch of the application's existing audio path.
    source.connect(analyser);
    axis.data = axisLabel(maxHz);
    const timer = view.setInterval(render, 1000 / fps);
    disconnect = () => {
      view.clearInterval(timer);
      try {
        source.disconnect(analyser);
      } catch (error) {
        // The application may have disconnected the source first.
        if (error.name !== "InvalidAccessError") throw error;
      }
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (host) {
      host.remove();
    } else {
      for (const node of nodes) node.remove();
    }
    disconnect?.();
  }

  return {connect, dispose};
}

export function mountSpectrum(source, options) {
  const spectrum = createSpectrum(options);
  try {
    spectrum.connect(source);
  } catch (error) {
    spectrum.dispose();
    throw error;
  }
  return spectrum.dispose;
}
