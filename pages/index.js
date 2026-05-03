import Head from "next/head";
import { useState } from "react";
import styles from "@/styles/Home.module.css";

function formatDuration(seconds) {
  const s = parseInt(seconds, 10);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(null);

  async function fetchInfo(e) {
    e.preventDefault();
    setError("");
    setInfo(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/info?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch info");
      setInfo(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleDownload(format) {
    setDownloading(format);
    const link = document.createElement("a");
    link.href = `/api/download?url=${encodeURIComponent(url)}&format=${format}`;
    link.click();
    setTimeout(() => setDownloading(null), 3000);
  }

  return (
    <>
      <Head>
        <title>YT Downloader</title>
        <meta name="description" content="Download YouTube videos as MP4 or MP3" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <div className={styles.container}>
          <h1 className={styles.title}>
            <span className={styles.ytIcon}>▶</span> YT Downloader
          </h1>
          <p className={styles.subtitle}>Paste a YouTube link to download as MP4 or MP3</p>

          <form onSubmit={fetchInfo} className={styles.form}>
            <input
              type="text"
              className={styles.input}
              placeholder="https://www.youtube.com/watch?v=..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <button type="submit" className={styles.fetchBtn} disabled={loading}>
              {loading ? "Fetching..." : "Get Video"}
            </button>
          </form>

          {error && <div className={styles.error}>{error}</div>}

          {info && (
            <div className={styles.card}>
              {info.thumbnail && (
                <img
                  src={info.thumbnail}
                  alt={info.title}
                  className={styles.thumbnail}
                />
              )}
              <div className={styles.meta}>
                <h2 className={styles.videoTitle}>{info.title}</h2>
                <p className={styles.author}>{info.author}</p>
                <p className={styles.duration}>Duration: {formatDuration(info.duration)}</p>
              </div>
              <div className={styles.buttons}>
                {info.hasVideo && (
                  <button
                    className={`${styles.dlBtn} ${styles.mp4}`}
                    onClick={() => handleDownload("mp4")}
                    disabled={downloading !== null}
                  >
                    {downloading === "mp4" ? "Starting..." : "Download MP4"}
                  </button>
                )}
                {info.hasAudio && (
                  <button
                    className={`${styles.dlBtn} ${styles.mp3}`}
                    onClick={() => handleDownload("mp3")}
                    disabled={downloading !== null}
                  >
                    {downloading === "mp3" ? "Starting..." : "Download MP3"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
