// "What's new" list. Newest first. Add a new entry at the top to announce something;
// people who haven't opened What's new since then see a dot on the dashboard.
// Keep the shop out of here: it isn't public yet.
export const UPDATES = [
  {
    id: "2026-12-10-3", date: "December 10, 2026", title: "Color everything",
    items: [
      ["🎨", "A color for every part", "Each section in Style and Effects now has its own Colors at the bottom, for whatever that section changes: background, name, @username, bio, status, badges, verified check, picture ring, button fill, text, outline and icons, card, glow, animations, emoji decorations, cursor trail, mouse arrow, music button, search button and the enter screen. Give each its own color."],
      ["🔒", "Lock to one color", "Or make everything one color with one pick (Effects › Effect colors). Untick anything you want to keep its own color. Text on a same-colored background switches to black or white so it stays readable."]
    ]
  },
  {
    id: "2026-12-10-2", date: "December 10, 2026", title: "Cleaner and easier to get around",
    items: [
      ["☰", "New menu on phones", "Search, What's new, Dashboard, Help and Log in or out are now in one menu at the top right."],
      ["📂", "Tidier editor", "Style and Effects are split into sections you can open and close. Each one shows what you picked, so you can see your setup at a glance."],
      ["📌", "Tabs that stay put", "The editor tabs stay at the top while you scroll, so switching is one tap."],
      ["👁", "Full-screen preview", "On phones, tap Preview to see your page full size. It also opens by itself when you move things around in Grid or Free layout."]
    ]
  },
  {
    id: "2026-12-10", date: "December 10, 2026", title: "Search",
    items: [
      ["🔍", "Find people", "Search by SpazConnections username or display name, or by the usernames on their links, like their TikTok or Instagram @. Tap the magnifying glass at the top."],
      ["🔎", "Search from any page", "Every page has a small 🔍 button in the top corner, so visitors can search without leaving. Owners can hide it in ⚙ Settings."],
      ["🙈", "You're in control", "Don't want to be found? Turn off search, or just link-username search, in ⚙ Settings under Profile details."]
    ]
  },
  {
    id: "2026-12-09-2", date: "December 9, 2026", title: "Way more ways to style your page",
    items: [
      ["🧩", "Full-look themes", "Every theme in Style is now a complete design (fonts, name style, card, buttons, background animation and effects), plus 7 new ones: Cyber, Vaporwave, Gold Rush, Inferno, Frost, Galaxy and Haunted."],
      ["🎨", "Effect colors", "Keep each effect's own colors, or pick Custom colors and recolor everything, animations included. 12 quick palettes, plus an option to tint emoji to match."],
      ["🔤", "Name fonts and styles", "21 fonts just for your name, plus gradient, chrome, rainbow, glitch, wave, fire, neon and more."],
      ["💬", "Status, badges and pronouns", "Add a status with an emoji, pronouns, your location and up to 8 badges (Settings ⚙)."],
      ["🖼️", "Picture shapes and effects", "Hexagon, heart, star, blob and more, in 4 sizes, with rainbow spin, float, glitch and other effects."],
      ["🪟", "Cards", "Put your profile on a glass, neon, rainbow or aurora panel, with 3D tilt."],
      ["🔘", "Button styles", "Glass, 3D, neon, brutal, holographic and more, plus hover effects and app-colored logos."],
      ["🌌", "Animated backgrounds", "Starfield, matrix, synthwave, aurora, lava lamp, hyperspace, waves and more, or a two-color gradient."],
      ["✨", "Cursor trails", "Smooth trails that follow your mouse or finger: glowing lines (ribbon, neon, rainbow, comet, electric, snake), particles (sparkles, stardust, bubbles, smoke, fire, pixels, ripples, echo) or emoji, in 3 sizes. Plus custom emoji cursors and a preview pad."],
      ["🎬", "Entrance animations", "Your page can fade, bounce, flip or cascade in when someone opens it."],
      ["🚪", "Enter screen and tab title", "A \"click to enter\" screen (so music plays with sound) and an animated browser tab title."],
      ["👁", "View counter", "Show how many people have viewed your page."]
    ]
  },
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
