# DevTools Audio Spectrum

Webサイトの音のスペクトラムを、DevToolsのDOMインスペクターで見るためのnpmパッケージです。
横方向は低音から高音に並ぶ対数周波数帯、縦方向は音の強さです。グラフの各行は独立したHTMLコメントなので、Firefoxなど、コメント内の改行が折りたたまれるインスペクターでも縦に並びます。

```html
<div data-devtools-audio-spectrum hidden>
  <!-- Audio spectrum (-90 to -20 dBFS) -->
  <!-- |.....#..........| -->
  <!-- |.....#....#.....| -->
  <!-- |....###...#.....| -->
  <!-- |....###..###....| -->
  <!-- 40 Hz → 16 kHz -->
</div>
```

## インストール

```sh
npm install github:H4M4CHi-ttr/devtools-audio-spectrum
```

`npm pack` で作った tarball からもインストールできます。

## Web Audioに接続する

```js
import { mountSpectrum } from "devtools-audio-spectrum";

// 既存のAudioNode。複数の音をまとめて表示する場合はマスターのGainNodeを渡す。
const dispose = mountSpectrum(masterGain);

// 表示が不要になったら呼ぶ。アプリの再生経路はそのまま使える。
dispose();
```

要素パネル（Chromeの **Elements**、Firefoxの **Inspector** など）で、`<body>` 直下の
`<div data-devtools-audio-spectrum>` を展開します。Firefoxでコメントが見えないときは、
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

## オプション

| 名前 | 既定値 | 説明 |
| --- | --- | --- |
| `parent` | `document.body` | 表示コンテナーを追加する要素 |
| `bands` | `32` | 周波数帯の数（8～48） |
| `rows` | `8` | グラフの行数（4～16） |
| `fps` | `10` | 1秒あたりの更新回数（1～30） |

## デモ

リポジトリのルートで `python -m http.server 8000 --bind 127.0.0.1` を実行し、
`http://127.0.0.1:8000/demo.html` を開きます。低音と高音を切り替えるとピークが左右に移動します。

## ライセンス

[MIT](./LICENSE)
