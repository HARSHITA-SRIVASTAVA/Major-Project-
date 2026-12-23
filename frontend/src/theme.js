// ─── THEME ─────────────────────────────────────────────────────────────────────
// Single source of truth for the MindBloom palette.
// Imported by App.jsx and by feature components (e.g. VoiceRecorder) so that
// every surface renders with exactly the same colours.
export const C = {
  blush: "#f7d6e0", blushMid: "#f0a8be", blushDark: "#c2607e",
  sage: "#d4e9d6", sageMid: "#a8cfab", sageDark: "#5a9460",
  lavender: "#e4daf7", lavenderMid: "#c2afe8", lavenderDark: "#7c5cbf",
  peach: "#fde8d0", peachMid: "#f8c799", peachDark: "#c97b35",
  sky: "#d3eaf9", skyMid: "#9fcbee", skyDark: "#3a7db5",
  cream: "#fdf8f0", white: "#ffffff",
  text: "#3a3040", textMuted: "#7a6e80", textLight: "#a89fb0",
  border: "rgba(180,160,195,0.25)",
  shadow: "rgba(160,130,180,0.12)",
};
