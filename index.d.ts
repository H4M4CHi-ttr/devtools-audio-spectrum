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

/** Mount a live HTML-comment spectrum. Returns a function that removes the view and analyser. */
export function mountSpectrum(source: AudioNode, options?: SpectrumOptions): () => void;
