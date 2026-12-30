type YouTubePlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
};

type YouTubeNamespace = {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
      };
    },
  ) => YouTubePlayer;
  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
};

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const VIDEO_ID = "D-BMnLVRW3c";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = String(whole % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function loadYouTubeApi(): Promise<YouTubeNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  return new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error("YouTube API unavailable"));
    };

    if (!document.querySelector("script[data-youtube-api]")) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.dataset.youtubeApi = "true";
      script.onerror = () => reject(new Error("YouTube API failed to load"));
      document.head.append(script);
    }
  });
}

export function initTrailer() {
  const root = document.querySelector<HTMLElement>("[data-trailer]");
  if (!root) return;

  const mount = root.querySelector<HTMLElement>("[data-trailer-mount]");
  const poster = root.querySelector<HTMLButtonElement>("[data-trailer-poster]");
  const resume = root.querySelector<HTMLButtonElement>("[data-trailer-resume]");
  const hit = root.querySelector<HTMLButtonElement>("[data-trailer-hit]");
  const controls = root.querySelector<HTMLElement>("[data-trailer-controls]");
  const toggle = root.querySelector<HTMLButtonElement>("[data-trailer-toggle]");
  const seek = root.querySelector<HTMLInputElement>("[data-trailer-seek]");
  const time = root.querySelector<HTMLElement>("[data-trailer-time]");
  const mute = root.querySelector<HTMLButtonElement>("[data-trailer-mute]");
  const full = root.querySelector<HTMLButtonElement>("[data-trailer-full]");
  if (!mount || !poster || !resume || !hit || !controls || !toggle || !seek || !time || !mute || !full) {
    return;
  }

  let player: YouTubePlayer | null = null;
  let frame = 0;
  let seeking = false;
  let expanding = false;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shouldGrow = root.hasAttribute("data-trailer-grow");

  const setPlaying = (playing: boolean) => {
    root.classList.toggle("is-playing", playing);
    toggle.setAttribute("aria-label", playing ? "Pause trailer" : "Play trailer");
    hit.setAttribute("aria-label", playing ? "Pause trailer" : "Play trailer");
    hit.hidden = !playing;
  };

  const sync = () => {
    if (!player) return;
    const duration = player.getDuration() || 0;
    const current = player.getCurrentTime() || 0;
    if (!seeking && duration > 0) {
      const progress = (current / duration) * 100;
      seek.value = String(progress);
      seek.style.setProperty("--progress", `${progress}%`);
    }
    time.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
    const muted = player.isMuted();
    root.classList.toggle("is-muted", muted);
    mute.setAttribute("aria-label", muted ? "Unmute trailer" : "Mute trailer");
  };

  const tick = () => {
    sync();
    if (player?.getPlayerState() === window.YT?.PlayerState.PLAYING) {
      frame = requestAnimationFrame(tick);
    } else {
      frame = 0;
    }
  };

  const startTicking = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const ensurePlayer = async () => {
    if (player) return player;
    const api = await loadYouTubeApi();
    const lockFrame = () => {
      const iframe = mount.querySelector("iframe");
      if (!iframe) return;
      iframe.removeAttribute("allowfullscreen");
      iframe.setAttribute("allowfullscreen", "false");
    };
    player = await new Promise<YouTubePlayer>((resolve) => {
      const instance = new api.Player(mount, {
        videoId: VIDEO_ID,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            lockFrame();
            resolve(instance);
          },
          onStateChange: (event) => {
            const playing = event.data === api.PlayerState.PLAYING;
            setPlaying(playing);
            if (playing) {
              root.classList.add("has-started");
              poster.hidden = true;
              resume.hidden = true;
              hit.hidden = false;
              controls.hidden = false;
              startTicking();
            } else {
              hit.hidden = true;
              if (root.classList.contains("has-started")) resume.hidden = false;
              sync();
            }
            if (event.data === api.PlayerState.ENDED) {
              setPlaying(false);
            }
          },
        },
      });
    });
    return player;
  };

  const play = async () => {
    try {
      const active = await ensurePlayer();
      root.classList.add("has-started");
      poster.hidden = true;
      resume.hidden = true;
      controls.hidden = false;
      active.playVideo();
    } catch {
      poster.hidden = true;
      mount.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&controls=0&disablekb=1&fs=0&modestbranding=1&rel=0&playsinline=1" title="Scratch trailer" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"></iframe>`;
    }
  };

  const expandThenPlay = () => {
    if (!shouldGrow || root.classList.contains("is-expanded")) {
      void play();
      return;
    }
    if (expanding) return;
    expanding = true;
    poster.hidden = true;

    const finish = () => {
      expanding = false;
      root.classList.add("is-expanded");
      void play();
    };

    if (reduceMotion.matches) {
      finish();
      return;
    }

    const onEnd = (event: TransitionEvent) => {
      if (event.target !== root || event.propertyName !== "width") return;
      root.removeEventListener("transitionend", onEnd);
      finish();
    };
    root.addEventListener("transitionend", onEnd);
    window.setTimeout(() => {
      if (!expanding) return;
      root.removeEventListener("transitionend", onEnd);
      finish();
    }, 900);
    requestAnimationFrame(() => {
      root.classList.add("is-expanded");
    });
  };

  poster.addEventListener("click", () => {
    expandThenPlay();
  });

  resume.addEventListener("click", () => {
    void play();
  });

  hit.addEventListener("click", () => {
    if (!player) return;
    if (player.getPlayerState() === window.YT?.PlayerState.PLAYING) player.pauseVideo();
    else player.playVideo();
  });

  toggle.addEventListener("click", () => {
    if (!player) {
      void play();
      return;
    }
    if (player.getPlayerState() === window.YT?.PlayerState.PLAYING) player.pauseVideo();
    else player.playVideo();
  });

  mute.addEventListener("click", () => {
    if (!player) return;
    if (player.isMuted()) player.unMute();
    else player.mute();
    sync();
  });

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.requestFullscreen();
  };

  full.addEventListener("click", () => {
    toggleFullscreen();
  });

  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement === root) root.focus();
  });

  const galleryOpen = () => document.documentElement.classList.contains("scratch-gallery-open");

  const playerKeysActive = () => {
    if (galleryOpen()) return false;
    if (document.fullscreenElement === root) return true;
    if (root.matches(":hover")) return true;
    return root.contains(document.activeElement);
  };

  const skipBy = (delta: number) => {
    if (!player) return;
    const duration = player.getDuration() || 0;
    const next = Math.min(duration, Math.max(0, (player.getCurrentTime() || 0) + delta));
    player.seekTo(next, true);
    sync();
  };

  document.addEventListener("keydown", (event) => {
    if (!playerKeysActive()) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const target = event.target instanceof Element ? event.target : null;
    const onSeek = Boolean(target?.closest("[data-trailer-seek]"));

    if (event.key === " " || event.code === "Space") {
      if (onSeek) return;
      event.preventDefault();
      if (!root.classList.contains("has-started")) {
        expandThenPlay();
        return;
      }
      if (!player) {
        void play();
        return;
      }
      if (player.getPlayerState() === window.YT?.PlayerState.PLAYING) player.pauseVideo();
      else player.playVideo();
      return;
    }

    if (event.key === "f" || event.key === "F") {
      event.preventDefault();
      toggleFullscreen();
      return;
    }

    if (event.key === "m" || event.key === "M") {
      if (!player) return;
      event.preventDefault();
      if (player.isMuted()) player.unMute();
      else player.mute();
      sync();
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (onSeek) return;
      if (!player) return;
      event.preventDefault();
      skipBy(event.key === "ArrowLeft" ? -10 : 10);
    }
  });

  seek.addEventListener("input", () => {
    seeking = true;
    if (!player) return;
    const duration = player.getDuration() || 0;
    const next = (Number(seek.value) / 100) * duration;
    seek.style.setProperty("--progress", `${seek.value}%`);
    time.textContent = `${formatTime(next)} / ${formatTime(duration)}`;
  });

  seek.addEventListener("change", () => {
    if (player) {
      const duration = player.getDuration() || 0;
      player.seekTo((Number(seek.value) / 100) * duration, true);
    }
    seeking = false;
    sync();
  });
}
