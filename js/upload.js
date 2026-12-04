// Upload a file from the phone to the site's Wix media, return its public URL.
import { wixRequest } from "/js/wix/client.js";

const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_AUDIO = 25 * 1024 * 1024;

// Shrink photos (not GIFs, which would lose their animation) so uploads are fast.
async function shrinkImage(file, size = 512) {
  if (file.type === "image/gif" || !file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, size / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], (file.name || "photo").replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

function guessType(file) {
  if (file.type) return file.type;
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  return { mov: "video/quicktime", mp3: "audio/mpeg", m4a: "audio/mp4", mp4: "video/mp4", wav: "audio/wav", gif: "image/gif", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" }[ext] || "application/octet-stream";
}

async function put(file, mimeType) {
  const name = (file.name || "file").replace(/[^\w.\-]+/g, "_").slice(0, 80);
  const gen = await wixRequest("/ricos/v1/ricos-document/generate-file-upload-url", { body: { mimeType, fileName: name } });
  if (!gen || !gen.uploadUrl) throw new Error("Couldn't start the upload. Try again.");
  const res = await fetch(gen.uploadUrl, { method: "PUT", headers: { "Content-Type": mimeType }, body: file });
  if (!res.ok) throw new Error("Upload failed (" + res.status + "). Try a smaller file.");
  const data = await res.json();
  const f = data && data.file;
  if (!f) throw new Error("Upload failed. Try again.");
  if (f.url) return f.url;
  if (mimeType.startsWith("audio/")) return "https://static.wixstatic.com/mp3/" + f.id;
  return "https://static.wixstatic.com/media/" + f.id;
}

export async function uploadImage(file, size = 512) {
  if (!file) throw new Error("Pick a picture first.");
  const type = guessType(file);
  if (!type.startsWith("image/")) throw new Error("That isn't a picture. Pick a JPG, PNG or GIF.");
  if (file.size > MAX_IMAGE) throw new Error("That picture is over 10 MB. Pick a smaller one.");
  const small = await shrinkImage(file, size);
  return put(small, small.type || type);
}

/** Video player upload: a video (MP4/MOV) or a GIF. Returns { url, kind }. */
export async function uploadVideoOrGif(file) {
  if (!file) throw new Error("Pick a file first.");
  const type = guessType(file);
  if (type === "image/gif") {
    if (file.size > MAX_IMAGE) throw new Error("That GIF is over 10 MB. Pick a smaller one.");
    return { url: await put(file, type), kind: "gif" };
  }
  if (type.startsWith("video/")) {
    if (file.size > 50 * 1024 * 1024) throw new Error("That video is over 50 MB. Trim it or pick a shorter one.");
    return { url: await put(file, type), kind: "video" };
  }
  throw new Error("Pick a video (MP4) or a GIF.");
}

export async function uploadSound(file) {
  if (!file) throw new Error("Pick a file first.");
  const type = guessType(file);
  if (!type.startsWith("audio/") && type !== "video/mp4" && type !== "video/quicktime") throw new Error("Pick an MP3 or MP4 file.");
  if (file.size > MAX_AUDIO) throw new Error("That file is over 25 MB. Trim it or pick a smaller one.");
  return put(file, type);
}
