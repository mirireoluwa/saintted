import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { ReleaseCountdown } from "../types/releaseCountdown";
import type { Track } from "../types/track";
import { trackEvent } from "../utils/analytics";
import { readHeroCache, videoUrlFromCountdown } from "../utils/heroCache";
import { optimizedVideoUrl, videoPosterUrl } from "../utils/heroVideo";
import { resolvePublicMediaUrl } from "../utils/mediaUrl";
import { HeroStories, useStorySlides } from "./HeroStories";
import "./Hero.css";

type HeroProps = {
  releaseConfig: ReleaseCountdown | null;
  releaseLoaded: boolean;
  summaryText?: string;
  tracks?: Track[];
  /** True once the track list has loaded (so the hero doesn't flip layouts mid-load). */
  tracksReady?: boolean;
};

type Featured = { track: Track; kind: "presave" | "listen" };

/** The release the hero points at: the next upcoming drop, otherwise the latest release. */
function pickFeatured(tracks: Track[]): Featured | null {
  const now = Date.now();
  const upcoming = tracks
    .filter((t) => t.is_unreleased && t.release_at && new Date(t.release_at).getTime() > now)
    .sort((a, b) => new Date(a.release_at!).getTime() - new Date(b.release_at!).getTime())[0];
  if (upcoming) return { track: upcoming, kind: "presave" };
  const released = tracks.filter((t) => !t.is_unreleased);
  const latest = released.find((t) => t.is_highlighted) ?? released[0];
  return latest ? { track: latest, kind: "listen" } : null;
}

function captionMeta(f: Featured): string {
  if (f.kind === "presave" && f.track.release_at) {
    const d = new Date(f.track.release_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `arriving ${d.toLowerCase()}`;
  }
  return [f.track.year, (f.track.meta || "").toLowerCase()].filter(Boolean).join(" · ");
}

export function Hero({ releaseConfig, releaseLoaded, summaryText, tracks = [], tracksReady = true }: HeroProps) {
  const featured = pickFeatured(tracks);
  const { slides: storySlides, ready: storiesReady } = useStorySlides(tracks, tracksReady);
  const hasStories = storySlides.length > 0;
  const [showAltTag, setShowAltTag] = useState(false);
  const [showDesc, setShowDesc] = useState(false);

  const [headerImageUrl, setHeaderImageUrl] = useState<string | null>(null);
  // last visit's hero config, so the right video can start before the API answers
  const [cachedHero] = useState(readHeroCache);
  const [headerImageFocus, setHeaderImageFocus] = useState({ x: 50, y: 50 });
  const [videoFocusMobile, setVideoFocusMobile] = useState({ x: 50, y: 50 });
  const [heroPhotoVisible, setHeroPhotoVisible] = useState(false);
  const [heroVideoReady, setHeroVideoReady] = useState(false);
  const [failedSrcs, setFailedSrcs] = useState<string[]>([]);
  const prevHeroMediaRef = useRef<string | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => setShowAltTag((prev) => !prev), 3200);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!releaseLoaded) {
      const cached = readHeroCache();
      if (cached) {
        const img = cached.imageUrl ? resolvePublicMediaUrl(cached.imageUrl) : "";
        setHeaderImageUrl(img || null);
        setHeaderImageFocus(cached.focus);
        setVideoFocusMobile(cached.videoFocusMobile);
      }
      return;
    }
    if (!releaseConfig) {
      setHeaderImageUrl(null);
      setHeaderImageFocus({ x: 50, y: 50 });
      setVideoFocusMobile({ x: 50, y: 50 });
      return;
    }
    const uploadedUrl = (releaseConfig.header_image_file_url || "").trim();
    const customUrl = (releaseConfig.header_image_url || "").trim();
    const imageUrlRaw = uploadedUrl || customUrl;
    setHeaderImageUrl(imageUrlRaw ? resolvePublicMediaUrl(imageUrlRaw) : null);
    setHeaderImageFocus({
      x: typeof releaseConfig.header_image_focus_x === "number" ? releaseConfig.header_image_focus_x : 50,
      y: typeof releaseConfig.header_image_focus_y === "number" ? releaseConfig.header_image_focus_y : 50,
    });
    setVideoFocusMobile({
      x: typeof releaseConfig.header_video_focus_mobile_x === "number" ? releaseConfig.header_video_focus_mobile_x : 50,
      y: typeof releaseConfig.header_video_focus_mobile_y === "number" ? releaseConfig.header_video_focus_mobile_y : 50,
    });
  }, [releaseLoaded, releaseConfig]);

  // Load the built-in video only once we know there is no uploaded one, so visitors never download both.
  const configKnown = releaseLoaded || cachedHero !== null;
  // (also the fallback if the config request fails)
  const rawVideo = releaseConfig ? videoUrlFromCountdown(releaseConfig) : (cachedHero?.videoUrl ?? "");
  const originalVideo = rawVideo ? resolvePublicMediaUrl(rawVideo) : configKnown ? "/hero-bg.mp4" : "";
  const optimizedVideo = optimizedVideoUrl(originalVideo);
  // if the compressed variant isn't available, fall back to the file as uploaded
  const activeVideoUrl = [optimizedVideo, originalVideo].find((u) => u && !failedSrcs.includes(u)) ?? "";
  const videoPoster = videoPosterUrl(originalVideo);

  useEffect(() => {
    const mediaKey = activeVideoUrl || headerImageUrl || "";
    if (!mediaKey) {
      prevHeroMediaRef.current = null;
      setHeroPhotoVisible(false);
      return;
    }
    if (prevHeroMediaRef.current === mediaKey) return;
    prevHeroMediaRef.current = mediaKey;
    setHeroPhotoVisible(false);
    const id = window.requestAnimationFrame(() => setHeroPhotoVisible(true));
    return () => window.cancelAnimationFrame(id);
  }, [headerImageUrl, activeVideoUrl]);

  useEffect(() => {
    if (!activeVideoUrl) {
      setHeroVideoReady(false);
      return;
    }
    const el = heroVideoRef.current;
    if (!el) return;

    const tryPlay = () => {
      el.muted = true;
      el.defaultMuted = true;
      const p = el.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    };
    const handleCanPlay = () => { setHeroVideoReady(true); tryPlay(); };
    const handlePlaying = () => { setHeroVideoReady(true); };
    const handleError = () => { setHeroVideoReady(false); setFailedSrcs((f) => [...f, activeVideoUrl]); };
    const handleVisibility = () => { if (document.visibilityState === "visible") tryPlay(); };

    setHeroVideoReady(false);
    el.addEventListener("canplay", handleCanPlay);
    el.addEventListener("playing", handlePlaying);
    el.addEventListener("error", handleError);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pageshow", tryPlay);
    tryPlay();
    return () => {
      el.removeEventListener("canplay", handleCanPlay);
      el.removeEventListener("playing", handlePlaying);
      el.removeEventListener("error", handleError);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pageshow", tryPlay);
    };
  }, [activeVideoUrl]);

  const copy = (
        <div className="hero__copy">
        <p className="eyebrow hero__eyebrow rise">
          artist +{" "}
          <span className={`hero-swap${showAltTag ? " hero-swap--alt" : ""}`}>
            <span className="hero-swap__line hero-swap__line--a">producer</span>
            <span className="hero-swap__line hero-swap__line--b">silence, selah</span>
          </span>
        </p>

        {/* hover (or tap) the name to reveal the tagline */}
        <div
          className="hero__name"
          role="presentation"
          onMouseEnter={() => setShowDesc(true)}
          onMouseLeave={() => setShowDesc(false)}
          onClick={() => setShowDesc((v) => !v)}
        >
          <span className="hero__line" aria-hidden>
            <span>
              <img className="hero__logo" src="/saintted-logo.webp" alt="" width={1938} height={212} decoding="async" fetchPriority="high" />
            </span>
          </span>
        </div>

        {summaryText ? (
          <div className={`hero__lede${showDesc ? " hero__lede--visible" : ""}`}>
            <span className="hero__rule" aria-hidden />
            <p>{summaryText}</p>
          </div>
        ) : null}


        {featured ? (
          <Link
            to={`/music/${featured.track.slug}`}
            className="hero__caption"
            onClick={() => trackEvent("track_click", { slug: featured.track.slug })}
          >
            <span className="hero__index">01</span>
            <span className="hero__caption-text">
              <strong>{featured.track.title}</strong>
              <small>{captionMeta(featured)}</small>
            </span>
            <span className="hero__caption-icon" aria-hidden>↗</span>
          </Link>
        ) : null}
      </div>
  );

  return (
    <section className={`hero${hasStories ? " hero--stories" : ""}`} aria-labelledby="hero-title">
      {/* the page's one h1, present on every frame of the story */}
      <h1 id="hero-title" className="sr-only">SAINTTED, a Nigerian alternative artist and producer from Lagos</h1>
      {headerImageUrl ? (
        <div
          className={`hero__photo${heroPhotoVisible ? " hero__photo--visible" : ""}`}
          style={{
            backgroundImage: `url(${headerImageUrl})`,
            backgroundPosition: `${headerImageFocus.x}% ${headerImageFocus.y}%`,
            transformOrigin: `${headerImageFocus.x}% ${headerImageFocus.y}%`,
          }}
          aria-hidden
        />
      ) : null}
      {activeVideoUrl ? (
        <video
          key={activeVideoUrl}
          ref={heroVideoRef}
          className={`hero__video${heroVideoReady || videoPoster ? " hero__video--visible" : ""}`}
          src={activeVideoUrl}
          poster={videoPoster || undefined}
          style={{ "--vf-x": `${videoFocusMobile.x}%`, "--vf-y": `${videoFocusMobile.y}%` } as React.CSSProperties}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden
        />
      ) : null}
      <div className="hero__scrim" aria-hidden />

      <div className="wrap hero__inner">
        {!storiesReady ? null : hasStories ? (
          <div className="hero__story">
            <HeroStories slides={storySlides} main={copy} />
          </div>
        ) : (
          copy
        )}
      </div>

      {/* vertical rail on the right edge; the accent segment slides down it */}
      {storiesReady && !hasStories ? (
      <a href="#latest" className="hero__scroll" aria-label="Scroll to the latest releases">
        <span className="hero__scroll-text">scroll</span>
        <span className="hero__scroll-line" aria-hidden />
      </a>
      ) : null}
    </section>
  );
}
