// The interface's words, in Chinese and Japanese. The character's replies
// stay Japanese either way, with Chinese subtitles under them.
import type { Emotion } from "../../../server/src/talk";
import type { Lang, Status } from "../core/talk";
import type { SceneChoice } from "./scene";

export type { Lang };

export type Strings = {
  status: Record<Status, string>;
  panels: { log: string; memory: string; settings: string };
  close: string;
  profile: string;
  profileAddress: string;
  profileGreeting: string;
  profileMemories: (count: number) => string;
  profileMemoriesEmpty: string;
  profileFaces: string;
  profileVoiceSample: string;
  playSample: string;
  pauseSample: string;
  seekSample: string;
  emotions: Record<Emotion, string>;
  logEmpty: string;
  replyMissing: string;
  replyFailed: (error: string) => string;
  replay: string;
  stop: string;
  memoryEmpty: (name: string) => string;
  memoryFailed: string;
  forget: string;
  settings: string;
  langLabel: string;
  micLangLabel: string;
  micLangHint: string;
  voice: string;
  voiceHint: string;
  voiceNotSet: string;
  voiceNotSetHint: string;
  spareVoiceSetting: string;
  spareVoiceHint: string;
  subtitles: string;
  subtitlesHint: string;
  motion: string;
  motionHint: string;
  roomTime: string;
  roomTimeHint: string;
  scene: Record<SceneChoice, string>;
  history: string;
  historyHint: (name: string) => string;
  clearHistory: string;
  clearAll: string;
  cancel: string;
  thinking: string;
  tapToHear: string;
  talkTo: (name: string) => string;
  micStart: string;
  micStop: string;
  stopSpeaking: string;
  send: string;
  earsLoading: string;
  spareVoice: string;
};

export const STRINGS: Record<Lang, Strings> = {
  zh: {
    status: {
      idle: "可以聊天",
      waiting: "正在想",
      speaking: "正在说话",
      warming: "正在准备声音",
      voicing: "正在生成语音",
      listening: "正在听你说话",
    },
    panels: { log: "聊天记录", memory: "她记住的事", settings: "设置" },
    close: "关闭",
    profile: "资料卡",
    profileAddress: "她怎么称呼你",
    profileGreeting: "开场白",
    profileMemories: (count) => `她记住的事 · 记住了 ${count} 件`,
    profileMemoriesEmpty: "她记住的事 · 还没有",
    profileFaces: "表情差分",
    profileVoiceSample: "音色预览",
    playSample: "播放音色预览",
    pauseSample: "暂停音色预览",
    seekSample: "音色预览播放位置，可拖动",
    emotions: {
      neutral: "平静",
      happy: "开心",
      laugh: "大笑",
      shy: "害羞",
      surprised: "惊讶",
      sad: "难过",
      angry: "生气",
      thinking: "思考",
      troubled: "困扰",
      sleepy: "困倦",
    },
    logEmpty: "还没有聊过。",
    replyMissing: "回复还没有来",
    replyFailed: (error) => `没有送到(${error})`,
    replay: "再听一遍",
    stop: "停下",
    memoryEmpty: (name) => `还没有记住什么。聊着聊着，${name}会把重要的事记下来。`,
    memoryFailed: "没能读出来。关掉再打开试试。",
    forget: "让她忘掉",
    settings: "设置",
    langLabel: "界面语言",
    micLangLabel: "麦克风语言",
    micLangHint: "中文用系统语音识别（需要联网），日语用离线模型。",
    voice: "用声音回复",
    voiceHint: "关掉就只用文字回复。",
    voiceNotSet: "声音还没有设置",
    voiceNotSetHint: "现在只用文字回复。设置好声音后会自动启用朗读。",
    spareVoiceSetting: "备用语音",
    spareVoiceHint: "主语音来不及时用备用声音朗读；关掉则等待主语音生成。",
    subtitles: "中文字幕",
    subtitlesHint: "在回复下面显示中文翻译。关掉可以练听力。",
    motion: "动态效果",
    motionHint: "让她呼吸、眨眼，说话时跟着律动。关掉就恢复静态头像。",
    roomTime: "房间的时间",
    roomTimeHint: "「自动」会随时刻变化。",
    scene: { auto: "自动", day: "白天", evening: "傍晚", night: "夜晚" },
    history: "聊天记录",
    historyHint: (name) => `删掉记录，${name}记住的事还会保留。`,
    clearHistory: "删除记录",
    clearAll: "全部删除",
    cancel: "算了",
    thinking: "正在想",
    tapToHear: "点一下听她的声音",
    talkTo: (name) => `对${name}说话`,
    micStart: "用声音说话",
    micStop: "停止语音输入",
    stopSpeaking: "让她停下",
    send: "发送",
    earsLoading: "正在准备听音",
    spareVoice: "现在用的是备用声音",
  },
  ja: {
    status: {
      idle: "お話しできます",
      waiting: "考えています",
      speaking: "話しています",
      warming: "声の準備をしています",
      voicing: "声を作っています",
      listening: "聞いています",
    },
    panels: { log: "これまでの会話", memory: "覚えていること", settings: "設定" },
    close: "閉じる",
    profile: "プロフィール",
    profileAddress: "あなたの呼び方",
    profileGreeting: "あいさつ",
    profileMemories: (count) => `覚えていること · ${count}件`,
    profileMemoriesEmpty: "覚えていること · まだない",
    profileFaces: "表情の差分",
    profileVoiceSample: "声のサンプル",
    playSample: "声のサンプルを聞く",
    pauseSample: "声のサンプルを止める",
    seekSample: "声のサンプルの再生位置（ドラッグできます）",
    emotions: {
      neutral: "ふつう",
      happy: "うれしい",
      laugh: "笑い",
      shy: "照れ",
      surprised: "驚き",
      sad: "悲しい",
      angry: "怒り",
      thinking: "考え中",
      troubled: "困り",
      sleepy: "眠い",
    },
    logEmpty: "まだ何も話していません。",
    replyMissing: "返事はまだありません",
    replyFailed: (error) => `届きませんでした(${error})`,
    replay: "もう一度聞く",
    stop: "止める",
    memoryEmpty: (name) => `まだ何も覚えていません。話しているうちに、${name}が大事なことを覚えていきます。`,
    memoryFailed: "読み込めませんでした。閉じて、もう一度開いてください。",
    forget: "忘れてもらう",
    settings: "設定",
    langLabel: "表示言語",
    micLangLabel: "マイクの言語",
    micLangHint: "中国語はシステムの音声認識（要ネット接続）、日本語はオフラインのモデルを使います。",
    voice: "声で返事をする",
    voiceHint: "オフにすると、文字だけで返事をします。",
    voiceNotSet: "声はまだ設定されていません",
    voiceNotSetHint: "今は文字だけで返事をします。声を設定すると読み上げが有効になります。",
    spareVoiceSetting: "予備の声",
    spareVoiceHint: "本来の声が間に合わないとき、予備の声で読み上げます。オフにすると、本来の声ができるまで待ちます。",
    subtitles: "中文の字幕",
    subtitlesHint: "返事の下に中国語の訳を表示します。オフにすると、聞き取りの練習になります。",
    motion: "動きの演出",
    motionHint: "呼吸やまばたき、話すときのうなずきを付けます。オフにすると静止画に戻ります。",
    roomTime: "部屋の時間",
    roomTimeHint: "「自動」では、時刻に合わせて変わります。",
    scene: { auto: "自動", day: "昼", evening: "夕方", night: "夜" },
    history: "会話の履歴",
    historyHint: (name) => `消しても、${name}が覚えていることは残ります。`,
    clearHistory: "履歴を消す",
    clearAll: "すべて消す",
    cancel: "やめる",
    thinking: "考え中",
    tapToHear: "タップして声を聞く",
    talkTo: (name) => `${name}に話しかける`,
    micStart: "声で話しかける",
    micStop: "声で話すのをやめる",
    stopSpeaking: "話すのを止める",
    send: "送る",
    earsLoading: "聞く準備をしています",
    spareVoice: "いまは予備の声で話しています",
  },
};
