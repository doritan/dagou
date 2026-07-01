import barkAudioUrl from "../狗叫.m4a?url";
import dogImageUrl from "../大狗.jpg?url";
import dogAudioUrl from "../大狗.m4a?url";
import yellImageUrl from "../叫.jpg?url";
import yellAudioUrl from "../叫.m4a?url";

export const ASSET_PATHS = {
  dog: dogAudioUrl,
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
