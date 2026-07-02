import { useState, useEffect, useRef } from "react";

type SmoothRevealOptions = {
  enabled: boolean;
  minChunkSize?: number;
  maxChunkSize?: number;
  intervalMs?: number;
  maxDurationMs?: number;
};

export function useSmoothTextReveal(
  text: string,
  options: SmoothRevealOptions
): {
  displayText: string;
  isRevealing: boolean;
  finish: () => void;
} {
  const {
    enabled,
    minChunkSize = 8,
    maxChunkSize = 24,
    intervalMs = 24,
    maxDurationMs = 4500,
  } = options;

  const [displayText, setDisplayText] = useState("");
  const [isRevealing, setIsRevealing] = useState(enabled);
  const textRef = useRef(text);
  const indexRef = useRef(0);
  const timerRef = useRef<any>(null);

  // Sync text reference
  useEffect(() => {
    textRef.current = text;
  }, [text]);

  const finish = useRef(() => {});
  finish.current = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setDisplayText(textRef.current);
    setIsRevealing(false);
  };

  useEffect(() => {
    if (!enabled || !text) {
      setDisplayText(text);
      setIsRevealing(false);
      return;
    }

    // Reset state
    setDisplayText("");
    setIsRevealing(true);
    indexRef.current = 0;

    const totalLength = text.length;
    if (totalLength === 0) {
      setIsRevealing(false);
      return;
    }

    // Calculate step size to stay under maxDurationMs
    // duration = (totalLength / chunkSize) * intervalMs <= maxDurationMs
    // => chunkSize >= (totalLength * intervalMs) / maxDurationMs
    const requiredChunkSize = (totalLength * intervalMs) / maxDurationMs;
    const chunkSize = Math.max(
      minChunkSize,
      Math.min(maxChunkSize, Math.ceil(requiredChunkSize))
    );

    timerRef.current = setInterval(() => {
      indexRef.current += chunkSize;
      if (indexRef.current >= totalLength) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setDisplayText(textRef.current);
        setIsRevealing(false);
      } else {
        setDisplayText(textRef.current.slice(0, indexRef.current));
      }
    }, intervalMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [text, enabled, minChunkSize, maxChunkSize, intervalMs, maxDurationMs]);

  // Handle user interaction triggers to instantly complete animation
  useEffect(() => {
    if (!isRevealing) return;

    const handleInteraction = () => {
      finish.current();
    };

    window.addEventListener("wheel", handleInteraction, { passive: true });
    window.addEventListener("touchmove", handleInteraction, { passive: true });
    window.addEventListener("keydown", handleInteraction, { passive: true });
    window.addEventListener("click", handleInteraction, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleInteraction);
      window.removeEventListener("touchmove", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
      window.removeEventListener("click", handleInteraction);
    };
  }, [isRevealing]);

  return {
    displayText,
    isRevealing,
    finish: () => finish.current(),
  };
}
