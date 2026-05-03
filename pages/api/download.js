import { spawn } from "child_process";
import { getBinaryPath } from "../../lib/ytdlp";

export const config = {
  api: {
    responseLimit: false,
  },
};

export default async function handler(req, res) {
  const { url, format } = req.query;

  if (!url || !format) {
    return res.status(400).json({ error: "Missing url or format" });
  }

  if (!["mp4", "mp3"].includes(format)) {
    return res.status(400).json({ error: "Format must be mp4 or mp3" });
  }

  try {
    const binPath = await getBinaryPath();

    // Get title for filename
    const titleProc = await new Promise((resolve, reject) => {
      const proc = spawn(binPath, ["--get-title", "--no-playlist", url]);
      let out = "";
      let err = "";
      proc.stdout.on("data", (c) => (out += c));
      proc.stderr.on("data", (c) => (err += c));
      proc.on("close", (code) => {
        if (code !== 0) return reject(new Error(err || "Failed to get title"));
        resolve(out.trim());
      });
      proc.on("error", reject);
    });

    const safeTitle = titleProc.replace(/[^\w\s-]/g, "").trim() || "video";
    const filename = `${safeTitle}.${format}`;

    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Type", format === "mp4" ? "video/mp4" : "audio/mpeg");

    const args =
      format === "mp4"
        ? [
            "-f", "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
            "--merge-output-format", "mp4",
            "-o", "-",
            "--no-playlist",
            url,
          ]
        : [
            "-x",
            "--audio-format", "mp3",
            "--audio-quality", "0",
            "-o", "-",
            "--no-playlist",
            url,
          ];

    const proc = spawn(binPath, args);

    proc.stdout.pipe(res);

    proc.stderr.on("data", (chunk) => {
      console.error("[yt-dlp]", chunk.toString());
    });

    proc.on("error", (err) => {
      console.error("spawn error:", err.message);
      if (!res.headersSent) res.status(500).json({ error: "Download failed" });
      else res.end();
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        console.error("yt-dlp exited with code", code);
        if (!res.writableEnded) res.end();
      }
    });

    req.on("close", () => proc.kill());
  } catch (err) {
    console.error("download error:", err.message);
    if (!res.headersSent) res.status(500).json({ error: err.message || "Download failed" });
    else res.end();
  }
}
