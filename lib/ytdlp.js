const https = require("https");
const http = require("http");
const fs = require("fs");
const path = require("path");

const BIN_DIR = path.join(process.cwd(), "bin");
const BIN_PATH = path.join(BIN_DIR, process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
const DOWNLOAD_URL =
  process.platform === "win32"
    ? "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
    : process.platform === "darwin"
    ? "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos"
    : "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp";

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const protocol = url.startsWith("https") ? https : http;

    function get(currentUrl) {
      protocol.get(currentUrl, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          const newUrl = res.headers.location;
          const newProtocol = newUrl.startsWith("https") ? https : http;
          newProtocol.get(newUrl, (res2) => {
            if (res2.statusCode >= 300 && res2.statusCode < 400 && res2.headers.location) {
              followRedirect(res2.headers.location, file, resolve, reject);
            } else {
              res2.pipe(file);
              file.on("finish", () => file.close(resolve));
              file.on("error", reject);
            }
          });
          return;
        }
        res.pipe(file);
        file.on("finish", () => file.close(resolve));
        file.on("error", reject);
      }).on("error", reject);
    }

    get(url);
  });
}

function followRedirects(url) {
  return new Promise((resolve, reject) => {
    function follow(currentUrl, depth) {
      if (depth > 10) return reject(new Error("Too many redirects"));
      const protocol = currentUrl.startsWith("https") ? https : http;
      protocol.get(currentUrl, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return follow(res.headers.location, depth + 1);
        }
        resolve({ res, finalUrl: currentUrl });
      }).on("error", reject);
    }
    follow(url, 0);
  });
}

async function downloadBinary() {
  if (!fs.existsSync(BIN_DIR)) fs.mkdirSync(BIN_DIR, { recursive: true });

  const tmp = BIN_PATH + ".tmp";
  console.log("Downloading yt-dlp binary...");

  const { res } = await followRedirects(DOWNLOAD_URL);

  await new Promise((resolve, reject) => {
    const file = fs.createWriteStream(tmp);
    res.pipe(file);
    file.on("finish", () => file.close(resolve));
    file.on("error", reject);
  });

  fs.renameSync(tmp, BIN_PATH);
  if (process.platform !== "win32") {
    fs.chmodSync(BIN_PATH, 0o755);
  }
  console.log("yt-dlp downloaded to", BIN_PATH);
}

async function getBinaryPath() {
  if (!fs.existsSync(BIN_PATH)) {
    await downloadBinary();
  }
  return BIN_PATH;
}

module.exports = { getBinaryPath, BIN_PATH };
