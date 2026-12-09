// "What's new" list. Newest first. Add a new entry at the top to announce something;
// people who haven't opened What's new since then see a dot on the dashboard.
// Keep the shop out of here: it isn't public yet.
export const UPDATES = [
  {
    id: "2026-12-09", date: "December 9, 2026", title: "Account recovery and Help",
    items: [
      ["🔑", "Forgot your password?", "Tap \"Forgot password?\" on the login page and we'll email you a reset link."],
      ["📧", "Forgot which email you used?", "Enter your @username instead and the reset link goes to that account's email."],
      ["🆘", "Can't get in at all?", "Send a request from the recovery page and we'll help you get back in."],
      ["🏷️", "Claim your username", "If someone took the @ that's yours, claim it from the new Help page (the ? button on your dashboard)."]
    ]
  },
  {
    id: "2026-12-07", date: "December 7, 2026", title: "Move things around",
    items: [
      ["🧲", "Grid lock and Free layout", "Drag your picture, name, bio and buttons anywhere. Grid lock lines everything up; Free lets you place things exactly."],
      ["@", "Show your usernames", "Buttons can show your @ on each app instead of the app's name."],
      ["🧹", "Cleaner pages", "The \"Made with SpazConnections\" line at the bottom of pages is gone."],
      ["⚑", "Report a page", "Visitors can report a page that breaks the rules."]
    ]
  },
  {
    id: "2026-12-05", date: "December 5, 2026", title: "Designs, effects and the Green theme",
    items: [
      ["💾", "Cfg tab", "Save your designs, switch between them, and share them with a code."],
      ["🍃", "Green theme", "Falling leaves, a smoke haze frame and a leaf crown in one tap."],
      ["❄️", "58 falling effects", "Snow, hearts, money, gaming, food and more, or pick your own emoji."],
      ["😺", "51 picture decorations", "Discord-style extras around your profile picture: ears, crowns, pets, orbits and more."],
      ["🌫️", "Smooth scrolling", "Your page fades softly at the screen edges as you scroll."]
    ]
  },
  {
    id: "2026-12-04", date: "December 4, 2026", title: "SpazConnections launches",
    items: [
      ["🖼️", "42 page frames", "Gold, neon, retro TV, garden, outer space and lots more."],
      ["✨", "Effects tab", "Banner art across the top of your page and button animations."],
      ["🎬", "Video player", "Add a YouTube video, an uploaded video or a GIF to your page."],
      ["📺", "Backlight mode", "Your page glows with the colors of your video, like a TV light."],
      ["🎵", "Background music", "Music plays on your page, with a small button to turn it off."],
      ["🌄", "Background image or GIF", "Put any picture or GIF behind your page."],
      ["🔗", "App logos", "Real app logos on your buttons, or logo-only round buttons."],
      ["🚀", "Your page, your links", "Make a page with all your links in one place and share one link."]
    ]
  }
];
export const LATEST = UPDATES[0].id;
const KEY = "sc_news_seen";
export function hasUnseen() { try { return (localStorage.getItem(KEY) || "") < LATEST; } catch { return false; } }
export function markSeen() { try { localStorage.setItem(KEY, LATEST); } catch {} }
