> **这是 morohaa 的 fork 增强版**（原作：[nyosegawa/muse-talk](https://github.com/nyosegawa/muse-talk)，Apache License 2.0）。
> 在原版基础上增加了：每句日语回复的简体中文翻译字幕（默认开、可关）、界面中/日切换（默认中文）、
> 点左上角状态栏打开角色资料卡、无声模式（`voiceFile` 为空时只显示文字+字幕+表情，填上路径即启用朗读），
> 头像的伪 Live2D 动态效果（呼吸、眨眼、说话律动，设置里可关），以及中文麦克风输入
> （设置里选麦克风语言，默认中文：中文走系统语音识别，日语走离线模型）。
>
> **これは morohaa による fork 拡張版です**（原作: [nyosegawa/muse-talk](https://github.com/nyosegawa/muse-talk)、Apache License 2.0）。
> 返事の各文に簡体字中国語の字幕、画面の中国語/日本語切り替え（既定は中国語）、名前プレートをタップして開く
> プロフィールカード、声なしモード（`voiceFile` が空なら文字と字幕と表情だけ）、
> 顔アイコンの疑似 Live2D 的な動き（呼吸・まばたき・話すときのうなずき、設定でオフ可）、
> 中国語のマイク入力（設定でマイクの言語を選ぶ。既定は中国語で、中国語はシステムの音声認識、
> 日本語はオフラインのモデル）を追加しています。

<p align="center"><img src="docs/images/banner.webp" alt="muse-talk" width="768"></p>

<p align="center">Muse に頼むだけで、自分のキャラクターと声で話せるスペースができます。</p>

muse-talk は、Muse のスペースのテンプレートと、それを組み立てる Muse のエージェント向けの手順書です。話しかけると、キャラクターが文ごとに表情を変えながら、声で返事をします。

<p align="center"><img src="docs/images/phones.webp" alt="昼、夕方、夜のスペース" width="768"></p>

- **返事は Muse 本体が考えます。** キャラクターの性格や話し方、覚えていることを渡して、Muse のエージェントが返事を書きます。返事の文にはそれぞれ感情が付き、顔アイコンがその感情に切り替わります。
- **顔アイコンは Muse が画像生成で作ります。** 喜び、笑い、照れ、驚き、悲しみなど10の表情を、1枚の基準の絵から作り、Muse が見て切り抜きます。
- **声は [irodori-cpu](https://github.com/nyosegawa/irodori-cpu) で作ります。** 自分の声の録音から作ることも、「明るく若い女性の声」のように言葉で作ることもできます。声が間に合わない文は、予備の声([chibi-tts](https://github.com/simulacra-inc/chibi-tts))で読みます。
- **PC では文字で、Android では声でも話せます。** PC の Muse ではスペースがマイクを使えないので、文字で話しかけて声で返事を聞きます。
- **見た目は Muse に頼んで変えられます。** 既定のガワは、時刻で昼、夕方、夜が変わる窓辺の部屋です。

<p align="center"><img src="docs/images/wide.webp" alt="PC の画面" width="768"></p>

## 使い方

Muse に次のように頼みます。最初に clone か pull を頼むのは、Muse が GitHub のページを古いキャッシュで読むことがあるからです。

```text
https://github.com/nyosegawa/muse-talk を clone して(あれば pull して)、skills/muse-talk/SKILL.md に従って、わたしの話し相手のスペースを作って。
名前はハル。見た目はこの画像の子。明るくて少しおっちょこちょい。声は明るく若い女性の声で。
```

キャラクターの絵を添付すると、その絵をもとに顔アイコンを作ります。サンプルのキャラクターの逆瀬川ちゃんで試すときは、「サンプルの逆瀬川ちゃんで」と頼みます。

Muse は、irodori-cpu とモデル(約 1.7 GB)を入れ、顔アイコンを作って見せ、声の候補を聞かせて選んでもらい、スペースを作ります。あとから次のように頼めます。

- 「ハルの見た目をもっと和風にして」「背景を海辺にして」
- 「照れた顔を作り直して」
- 「声をもう少し落ち着いた感じにして」
- 「ハルに、わたしの誕生日は5月3日だって覚えておいてもらって」

他人の声を、本人の同意なくまねることはできません(Irodori-TTS のライセンス)。

## 动态效果（伪 Live2D）

头像不是一张死图：待机时会轻微呼吸、左右轻摆，随机眨眼（偶尔连眨两次），说话时按语音音量律动点头
（纯文字回复时用说话节奏），表情切换是交叉淡入。设置里有「动态效果」开关，默认开，关掉恢复静态头像；
系统开启「减少动态效果」时也会自动静止。动画只作用于头像内部，不影响背景、对话框和键盘过渡。

眨眼需要一张**闭眼差分图**，是可选的：没配就只是不眨眼，其余动画照常。新角色建的时候这样做：

1. 拿基准脸（neutral 的原图）做图片编辑，只改眼睛：`Change only the eyes to gently closed, eyelids
   lowered in a calm blink. Keep everything else exactly the same`（其余要求同表情差分：同构图、同发型、
   同背景）。眉毛和嘴保持 neutral 的样子即可——运行时只截取眼部羽化区域叠在当前表情上，
   眉毛嘴型仍跟随表情。
2. 用和十张表情**完全相同的裁切框**裁成方形，存为 Space 的 `client/src/character/faces/blink.webp`。
3. 在 `server/src/character.json` 里填 `"faces": { "blink": "character/faces/blink.webp", "blinkEyeY": 50 }`。
   `blinkEyeY` 是裁切后方形图里眼睛中心的纵向位置（百分比，从上往下量；样本角色逆瀬川ちゃん是 57）。
   眼睛不在羽化带里、眨眼时露出半只眼，就调这个数。`blink` 留空字符串即关闭眨眼。

大笑表情本来就闭眼，会自动跳过眨眼；犯困表情眨得更慢更少。

**動きの演出（疑似 Live2D）**: 顔アイコンは待機中に呼吸と小さな揺れ、ランダムなまばたき、
話すときは声の大きさに合わせたうなずきをします。設定のスイッチ（既定オン）で止められます。
まばたきには目を閉じた差分画像が任意で必要です。基準の顔から目だけを閉じた絵を作り、
表情と同じ枠で切り抜いて `client/src/character/faces/blink.webp` に置き、
`character.json` の `faces.blink` にそのパス、`faces.blinkEyeY` に切り抜き後の正方形での
目の中心の縦位置（%）を書きます。空ならまばたきだけ無効になります。

## しくみ

```text
ページ ──talk──▶ spawnTask ──▶ Muse のエージェント(キャラクターとして返事を書く)
  ▲                               │ 1. saveReply: 文と感情
  │                               │ 2. speak-reply.py: irodori-cpu serve で文ごとに音声を作り、
  │                               │    スペースのフォルダーの shared/voice/ に置く
  └── ポーリング ◀────────────────┘
      文ごとに readVoice で音声を読み、顔を切り替えて再生する。間に合わない文は chibiSpeak で読む
```

irodori-cpu は、返事を書くエージェントと同じ VM で動きます。VM が再起動すると止まるので、しばらく話していないスペースを開いたときに、声の準備を先に始めます。

## ファイル

| パス | 中身 |
|---|---|
| `skills/muse-talk/` | Muse のエージェントが読む手順書。顔、声、スペース、ガワの手順は `references/` |
| `template/` | スペースのテンプレート。`client/src/core/` が会話と声とマイク、`client/src/skin/` がガワ |
| `scripts/speak-reply.py` | エージェントが返事の音声を作るスクリプト |
| `scripts/fetch-chibi.py` | 予備の声のモデルをスペースのフォルダーに置くスクリプト |
| `scripts/faces.py` | 顔アイコンを切り抜くスクリプト。範囲を読む目盛りを描くことと、渡された範囲で切り抜くことだけをする |
| `examples/sakasegawa/` | サンプルのキャラクター、逆瀬川ちゃんの顔アイコンと作り方 |

## ライセンス

コードは Apache License 2.0 です([LICENSE](LICENSE))。irodori-cpu のモデル(Irodori-TTS)、chibi-tts と chibi-asr のモデルには、それぞれのライセンスがあります。
