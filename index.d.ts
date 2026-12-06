export interface SpectrumOptions {
  /** Mount within an element instead of immediately before the document's root element. */
  parent?: Element;
  /** Number of logarithmic frequency bands, from 8 to 48. Defaults to 40. */
  bands?: number;
  /** Number of graph rows, from 4 to 16. Defaults to 10. */
  rows?: number;
  /** Updates per second in the foreground, from 1 to 30. Defaults to 10. */
  fps?: number;
}

export interface Spectrum {
  /** Connect a source once, when playback is ready to start. */
  connect(source: AudioNode): void;
  /** Remove the comments and disconnect the analyser, if connected. */
  dispose(): void;
}

/** Mount the comment rows immediately. An audio source can be connected later. */
export function createSpectrum(options?: SpectrumOptions): Spectrum;

/** Mount a live HTML-comment spectrum. Returns a function that removes the view and analyser. */
export function mountSpectrum(source: AudioNode, options?: SpectrumOptions): () => void;
