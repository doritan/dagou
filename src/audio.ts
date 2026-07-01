import barkAudioUrl from "../狗叫.m4a?url";
import dogImageUrl from "../大狗.jpg?url";
import yellImageUrl from "../叫.jpg?url";
import yellAudioUrl from "../叫.m4a?url";
import { clamp, MAX_STEP } from "./state";

const dogClipModules = import.meta.glob<string>("./generated-dog-clips/dog-step-*.m4a", {
  eager: true,
  query: "?url",
  import: "default",
});

export const DOG_CLIP_PLAYBACK_RATE = 1;
export const DOG_CLIP_URLS = Object.entries(dogClipModules)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([, url]) => url);

function requireDogClipUrl(index: number): string {
  const url = DOG_CLIP_URLS[index];

  if (!url) {
    throw new Error(`Missing preprocessed dog clip for step ${index}`);
  }

  return url;
}

export function dogClipUrlForStep(step: number): string {
  const index = clamp(Math.round(step), 0, MAX_STEP);
  return requireDogClipUrl(index);
}

export const ASSET_PATHS = {
  dog: requireDogClipUrl(0),
  yell: yellAudioUrl,
  bark: barkAudioUrl,
  dogImage: dogImageUrl,
  yellImage: yellImageUrl,
} as const;

export interface AudioPlayback {
  audio: HTMLAudioElement;
  finished: Promise<void>;
  stop: () => void;
}

type PitchAudioElement = HTMLAudioElement & {
  preservesPitch?: boolean;
  mozPreservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
};

export function createManagedAudio(src: string, playbackRate = 1): HTMLAudioElement {
  const audio = new Audio(src) as PitchAudioElement;
  audio.preload = "auto";
  audio.playbackRate = playbackRate;
  audio.defaultPlaybackRate = playbackRate;
  audio.preservesPitch = false;
  audio.mozPreservesPitch = false;
  audio.webkitPreservesPitch = false;
  return audio;
}

export function startPlayback(src: string, playbackRate = 1): AudioPlayback {
  const audio = createManagedAudio(src, playbackRate);
  let settled = false;
  let resolveFinished: () => void;

  const finished = new Promise<void>((resolve) => {
    resolveFinished = resolve;
  });

  const cleanup = (): void => {
    audio.removeEventListener("ended", handleEnded);
    audio.removeEventListener("error", handleEnded);
  };

  const settle = (): void => {
    if (settled) {
      return;
    }
    settled = true;
    cleanup();
    resolveFinished();
  };

  const handleEnded = (): void => {
    settle();
  };

  audio.addEventListener("ended", handleEnded, { once: true });
  audio.addEventListener("error", handleEnded, { once: true });

  void audio.play().catch(() => {
    settle();
  });

  return {
    audio,
    finished,
    stop: () => {
      stopAudio(audio);
      settle();
    },
  };
}

export async function playOnce(src: string, playbackRate = 1): Promise<HTMLAudioElement> {
  const playback = startPlayback(src, playbackRate);
  await playback.finished;
  return playback.audio;
}

export function stopAudio(audio?: HTMLAudioElement | null): void {
  if (!audio) {
    return;
  }

  audio.pause();
  try {
    audio.currentTime = 0;
  } catch {
    // Some browsers throw when currentTime is set before metadata loads.
  }
  audio.removeAttribute("src");
  audio.load();
}
