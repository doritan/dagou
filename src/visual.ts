import { clamp, type AppState } from "./state";
import { ASSET_PATHS } from "./audio";

export interface VisualElements {
  root: HTMLElement;
  dogImage: HTMLImageElement;
  smokeLayer: HTMLElement;
  dogValueLabel: HTMLElement;
}

export interface VisualController {
  showReady: (state: AppState) => void;
  showHolding: (state: AppState, shakeX: number, shakeY: number) => void;
  showReleaseImage: () => void;
  animateReleaseZoom: (audio: HTMLAudioElement) => () => void;
  showDogBarkImage: (isOpen: boolean) => void;
  clearEffects: () => void;
  setStatusText: (state: AppState) => void;
}

export function smokeOpacityForDogValue(dogValue: number): number {
  const progress = clamp((dogValue - 6) / 94, 0, 1);

  if (progress === 0) {
    return 0;
  }

  return clamp(0.36 + progress * 0.64, 0, 1);
}

export function createVisualController(elements: VisualElements): VisualController {
  const setVar = (name: string, value: string): void => {
    elements.root.style.setProperty(name, value);
  };

  const setStatusText = (state: AppState): void => {
    elements.dogValueLabel.textContent = `大狗值：${Math.round(state.dogValue)}%`;
  };

  const clearEffects = (): void => {
    setVar("--dog-red", "0");
    setVar("--dog-scale", "1");
    setVar("--shake-x", "0px");
    setVar("--shake-y", "0px");
    setVar("--smoke-opacity", "0");
  };

  const showReady = (state: AppState): void => {
    elements.dogImage.src = ASSET_PATHS.dogImage;
    clearEffects();
    setStatusText(state);
  };

  const showHolding = (state: AppState, shakeX: number, shakeY: number): void => {
    const heatProgress = clamp(state.dogValue, 0, 200) / 200;
    const redIntensity = heatProgress ** 0.72;
    const smokeOpacity = smokeOpacityForDogValue(state.dogValue);

    elements.dogImage.src = ASSET_PATHS.dogImage;
    setVar("--dog-red", redIntensity.toFixed(3));
    setVar("--dog-scale", "1");
    setVar("--shake-x", `${shakeX.toFixed(2)}px`);
    setVar("--shake-y", `${shakeY.toFixed(2)}px`);
    setVar("--smoke-opacity", smokeOpacity.toFixed(3));
    setStatusText(state);
  };

  const showReleaseImage = (): void => {
    elements.dogImage.src = ASSET_PATHS.yellImage;
    setVar("--dog-red", "0");
    setVar("--shake-x", "0px");
    setVar("--shake-y", "0px");
    setVar("--smoke-opacity", "0");
  };

  const animateReleaseZoom = (audio: HTMLAudioElement): (() => void) => {
    let frameId = 0;
    let stopped = false;

    const tick = (): void => {
      if (stopped) {
        return;
      }

      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 1;
      const progress = Math.min(1, audio.currentTime / duration);
      setVar("--dog-scale", (1 + progress * 0.5).toFixed(3));
      frameId = window.requestAnimationFrame(tick);
    };

    tick();

    return () => {
      stopped = true;
      window.cancelAnimationFrame(frameId);
      setVar("--dog-scale", "1");
    };
  };

  const showDogBarkImage = (isOpen: boolean): void => {
    elements.dogImage.src = isOpen ? ASSET_PATHS.yellImage : ASSET_PATHS.dogImage;
  };

  return {
    showReady,
    showHolding,
    showReleaseImage,
    animateReleaseZoom,
    showDogBarkImage,
    clearEffects,
    setStatusText,
  };
}
