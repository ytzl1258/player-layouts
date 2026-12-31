// 基于 Yingxia 的 Standard 播放器布局修改：
// 1) 播放/暂停、快退、快进、屏幕锁定、截图统一缩小到与倍速/字幕同尺寸，放在进度条左下方；
// 2) 下一集、选集、弹幕、字幕、倍速、旋转等放在进度条右下方；进度条上方不再放操作图标。
// 用法：复制本文件 → 放到可访问的网址 → 在 Sources › Player Layouts 添加该网址。
// Everything here is explained in Docs/player-layouts.md.
//
// A part the video doesn't offer (Next on a film, Subtitles turned off in Settings) takes no room, so there is no
// need to check for it.

export const name = "Standard (Bottom Transport)";
export const author = "Yingxia";
export const version = "5";

// ---- How it looks. Change these first. ----

const look = {
  // The player's glass: true, false for none, or { style: "clear", tint: "#ff5a5f55", radius: 12 }.
  glass: {
    back: true, toolbar: true, middle: true, lists: true, choices: true, fullScreen: true, lock: true, saveFrame: true,
    time: true,              // true or false
  },
  // 底部图标 32pt，播放键略大突出；顶部工具栏降到 36pt，上下尺寸拉近。
  size: {
    back: 40, toolbar: 36, play: 36, skip: 32, lists: 32, choices: 32, fullScreen: 32, lock: 28, saveFrame: 28,
    inlinePlay: 32, inlineSkip: 28,      // in a video's page
  },
  // null is the usual colour: white, and red for LIVE.
  color: { icons: null, title: null, played: "#ffffff", track: "#ffffff40", live: null },
  title: [17, "semibold"],
  time: [11, "medium"],
  seekBar: { thickness: 3, knob: 10 },   // knob: 0 shows it only while it is held
  // The badges (4K, HDR, HEVC…). null keeps what the viewer chose in Settings › Video Tag Style.
  badges: {
    size: null,              // their type in points; the usual one is 13
    look: null,              // "badges", "plain", "capsules" or "colors"
    tiles: null,             // false: no glass behind each
    show: null,              // for example ["resolution", "range", "codec"]
  },
  liveBadge: 12,
  logo: 1,                   // times its usual size，保持原剧名样式与尺寸
  margin: { top: 16, bottom: 18, horizontal: 16 },  // 底部留出 Home 指示条的距离，防误触
  inlineMargin: { top: 8, bottom: 6, horizontal: 8 },
  gap: { toolbar: 0, lists: 2, middle: 10, rows: 8 },
  shade: { top: 150, bottom: 140, inlineTop: 70, inlineBottom: 80 },
};

// ---- Where everything goes. ----

export default ({ player }) => {
  const { inline, upright, bottom } = player;
  const { glass, size, color, gap } = look;
  const icon = (part, side) => part.size(side).color(color.icons);
  // Held upright, the buttons have a row of their own under the seek bar, except beside a live channel's badge.
  const ownRow = upright && !inline && bottom !== "live";

  // ---- The top: Back, the title, and the buttons in one capsule ----

  const toolbar = audio => HStack({ spacing: gap.toolbar },
    Status(),
    [AirPlay(), PictureSize(), PictureAspect(), Favorite(), PictureInPicture(), ChangeSource(), SkipIntro(), audio && Audio(), Settings()]
      .filter(Boolean).map(part => icon(part, size.toolbar)),
  ).glass(glass.toolbar);
  const back = () => icon(Back(), size.back).glass(glass.back);

  const title = () => HStack({ spacing: 12 }, Title().font(...look.title).color(color.title), Spacer(), TitleStatus());

  // One row when it fits. Else the title gets a row to itself; on the narrowest screens the buttons do, and Back
  // stands beside the title.
  const topRows = audio => inline
    ? HStack({ spacing: 0 }, back(), Spacer(), toolbar(audio))
    : ViewThatFits(
        HStack({ spacing: 12 }, back(), title().minWidth(160), toolbar(audio)),
        VStack({ spacing: 10, align: "trailing" }, HStack({ spacing: 12 }, back(), Spacer(), toolbar(audio)), title()),
        VStack({ spacing: 10, align: "trailing" }, HStack(Spacer(), toolbar(audio)), HStack({ spacing: 12 }, back(), title())),
      );

  // Too many buttons for the screen: Audio goes under them.
  const top = ViewThatFits(
    topRows(true),
    VStack({ spacing: 10, align: "trailing" }, topRows(false), icon(Audio(), size.toolbar).glass(glass.toolbar)),
  );

  // ---- The bottom: the seek bar and the buttons by it ----

  const lists = names =>
    [Next(), Episodes({ names }), Channels({ names }), Guide({ names }), BackToLive({ names })].map(part => icon(part, size.lists));
  // Subtitles is orange while they show, so it keeps its own colour.
  const choices = () => [
    icon(Unmute(), size.choices), icon(Danmaku(), size.choices), Subtitles().size(size.choices),
    icon(Speed(), size.choices), icon(Rotate(), size.choices), icon(FullScreen(), size.fullScreen),
  ];

  // Under the seek bar, left: skip back, play/pause, skip forward, lock and save frame — all at choices size.
  const leftActions = () => HStack({ spacing: gap.middle },
    icon(SkipBack(), inline ? size.inlineSkip : size.skip),
    icon(PlayPause(), inline ? size.inlinePlay : size.play).keepsPlace(),
    icon(SkipForward(), inline ? size.inlineSkip : size.skip),
    icon(Lock(), size.lock),
    icon(SaveFrame(), size.saveFrame),
  ).glass(glass.middle).hidesWhileScrubbing();

  // Under the seek bar, right: the lists and choices that used to sit over the seek bar.
  const rightActions = names => HStack({ spacing: gap.lists },
    ...lists(names),
    ...choices(),
  ).glass(glass.choices);

  // One row directly below the seek bar when it fits; on narrow (portrait) screens the two
  // capsules stack in two rows instead of being clipped.
  const actionRow = names => ViewThatFits(
    HStack({ spacing: gap.rows }, leftActions(), Spacer(), rightActions(names)),
    VStack({ spacing: gap.rows },
      HStack({ spacing: 0 }, leftActions(), Spacer()),
      HStack({ spacing: 0 }, Spacer(), rightActions(names)),
    ),
  );

  // The time stands beside the bar (Settings › Playback): with the buttons elsewhere the bar needs one row only.
  const bar = SeekBar({ timeRow: !(player.timeBeside && ownRow), track: color.track, ...look.seekBar })
    .font(...look.time).color(color.played).glass(glass.time);

  // The names go when the row is too narrow for them.
  let controls;
  if (ownRow) {
    controls = VStack({ spacing: gap.rows }, bar, ReplayBar(), actionRow(true));
  } else if (bottom === "replay") {
    controls = VStack({ spacing: gap.rows }, bar, ReplayBar(), actionRow(true));
  } else {
    // Live channels keep their badge beside the bar; no controls are drawn over the seek bar.
    const barRow = bottom === "live"
      ? HStack({ spacing: gap.rows }, LiveBadge().size(look.liveBadge).color(color.live), bar)
      : bar;
    controls = VStack({ spacing: gap.rows }, barRow, actionRow(true));
  }

  const badges = Tags({ look: look.badges.look, show: look.badges.show }).size(look.badges.size);
  if (look.badges.tiles !== null) badges.glass(look.badges.tiles);

  // SeekBar 自身上方带有较大留白，用负间距把剧名与徽章压进这段留白，紧贴进度条上方。
  const below = VStack({ spacing: inline ? -24 : -52 },
    HStack({ spacing: 0, align: "bottom" }, Logo().scale(look.logo), Spacer(), badges).hidesWhileScrubbing(),
    controls,
  );

  // ---- All of it ----

  return ZStack(
    Shade("top", inline ? look.shade.inlineTop : look.shade.top),
    Shade("bottom", inline ? look.shade.inlineBottom : look.shade.bottom),
    ZStack(
      top.topBar().align("topTrailing"),
      below.align("bottomTrailing"),
    ).padding(inline ? look.inlineMargin : look.margin),
  );
};
