import { spawn } from "child_process";
import { getBinaryPath } from "../../lib/ytdlp";

export default async function handler(req, res) {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: "Missing url parameter" });
  }

  try {
    const binPath = await getBinaryPath();

    const data = await new Promise((resolve, reject) => {
      const proc = spawn(binPath, [
        "--dump-json",
        "--no-playlist",
        url,
      ]);

      let stdout = "";
      let stderr = "";

      proc.stdout.on("data", (chunk) => (stdout += chunk));
      proc.stderr.on("data", (chunk) => (stderr += chunk));

      proc.on("close", (code) => {
        if (code !== 0) return reject(new Error(stderr || "yt-dlp failed"));
        try {
          resolve(JSON.parse(stdout));
        } catch {
          reject(new Error("Failed to parse video info"));
        }
      });

      proc.on("error", reject);
    });

    const thumbnail =
      data.thumbnails?.slice().reverse().find((t) => t.url)?.url ||
      data.thumbnail;

    return res.status(200).json({
      title: data.title,
      thumbnail,
      duration: data.duration,
      author: data.uploader || data.channel,
      hasVideo: true,
      hasAudio: true,
    });
  } catch (err) {
    console.error("info error:", err.message);
    return res.status(500).json({ error: err.message || "Failed to fetch video info" });
  }
}
