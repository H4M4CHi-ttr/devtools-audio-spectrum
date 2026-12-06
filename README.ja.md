# DevTools Audio Spectrum

[English README](./README.md)

Webサイトの音のスペクトラムを、DevToolsのDOMインスペクターで見るためのnpmパッケージです。
横方向に低音から高音までの対数周波数帯を並べ、縦方向は1マスを8段階のブロック記号で描きます。
既定では、グラフの各行を独立したHTMLコメントとして、ドキュメント直下の `<html>` の前に挿入します。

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

## インストール

GitHubから直接インストールできます。

```sh
npm install github:H4M4CHi-ttr/devtools-audio-spectrum
```

このチェックアウトを `npm pack` してから、作成した tarball を利用できます。

```sh
npm install ./devtools-audio-spectrum-0.3.0.tgz
```

## Web Audioに接続する

```js
import { mountSpectrum } from "devtools-audio-spectrum";

// 既存のAudioNode。複数の音をまとめて表示する場合はマスターのGainNodeを渡す。
const dispose = mountSpectrum(masterGain);

// 表示が不要になったら呼ぶ。アプリの再生経路はそのまま使える。
dispose();
```

要素パネル（Chromeの **Elements**、Firefoxの **Inspector** など）で、
`<!doctype html>` と `<html>` の間にある `AUDIO SPECTRUM` を探します。
Firefoxでコメントが見えないときは、
[開発者ツールの設定](https://firefox-source-docs.mozilla.org/devtools-user/settings/)で **Show comments** を有効にしてください。
JavaScriptがコメントを更新するため、確認するのは実行中のDOMです。

### `<audio>` / `<video>` の音を表示する

```js
import { mountSpectrum } from "devtools-audio-spectrum";

const media = document.querySelector("audio"); // video でも同じ
document.querySelector("#play").addEventListener("click", async () => {
  const context = new AudioContext();
  const source = context.createMediaElementSource(media);
  source.connect(context.destination);
  mountSpectrum(source);
  await context.resume();
  await media.play();
}, { once: true });
```

すでに `MediaElementAudioSourceNode` を作成している場合は、そのノードを再利用してください。
別オリジンの素材は、配信元がCORSを許可し、読み込み前にメディア要素に `crossorigin="anonymous"` を設定した場合に使えます。
対象はページが `AudioNode` として渡した音です。

再生前にコメントを表示する場合は、先に `createSpectrum()` を呼びます。
プレーヤーを起動したときに `connect()` で音源を接続すると、同じコメント行が更新されます。

```js
import { createSpectrum } from "devtools-audio-spectrum";

const spectrum = createSpectrum();
// AudioContext と再生経路を準備したあとに、既存の音源を接続する。
spectrum.connect(masterGain);
// 表示が不要になったら spectrum.dispose() を呼ぶ。
```

## オプション

| 名前 | 既定値 | 説明 |
| --- | --- | --- |
| `parent` | ドキュメントのルート要素の直前 | 指定すると、その要素の中に非表示のコンテナーを追加 |
| `bands` | `40` | 周波数帯の数（8～48） |
| `rows` | `10` | グラフの行数（4～16） |
| `fps` | `10` | 1秒あたりの更新回数（1～30） |

## デモ

[GitHub Pagesでデモを開く](https://h4m4chi-ttr.github.io/devtools-audio-spectrum/)

公開デモを開くと、DevToolsの要素パネルで `<html>` の直前にコメント行が並びます。
サンプル曲は「その一歩を、誰も奪えない」（A Step Beyond Their Grasp）です。
手元の音楽ファイルを選ぶと、ブラウザ内で再生してスペクトラムを更新します。

ローカルでサンプル曲を試す場合は `git lfs pull` で音源を取得し、
リポジトリのルートで `python -m http.server 8000 --bind 127.0.0.1` を実行して、
`http://127.0.0.1:8000/demo.html` を開きます。

## ライセンス

コードとサンプル曲には、作者が保有する権利の範囲で [MIT](./LICENSE) を適用します。
