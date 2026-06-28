"use client";

import * as React from "react";
import { Mic, MicOff } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

interface VoiceInputButtonProps {
  onTranscriptUpdate: (text: string) => void;
  onListeningStateChange?: (isListening: boolean) => void;
}

export function VoiceInputButton({ onTranscriptUpdate, onListeningStateChange }: VoiceInputButtonProps) {
  const [isListening, setIsListening] = React.useState(false);
  const recognitionRef = React.useRef<any>(null);
  const { locale } = useTranslation();

  React.useEffect(() => {
    // Clean up recognition on unmount
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error("Speech recognition is not supported in this browser. Please use Chrome or Safari.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = true;
      recognition.interimResults = true;

      // Select speech language based on locale
      if (locale === "bn") {
        recognition.lang = "bn-BD";
      } else {
        recognition.lang = "en-US";
      }

      recognition.onstart = () => {
        setIsListening(true);
        onListeningStateChange?.(true);
        toast.info("Microphone listening... speak now.");
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const currentText = finalTranscript || interimTranscript;
        onTranscriptUpdate(currentText);
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        if (event.error === "not-allowed") {
          toast.error("Microphone access denied. Please verify browser permissions.");
        } else {
          toast.error(`Dictation error: ${event.error}`);
        }
        stopListening();
      };

      recognition.onend = () => {
        setIsListening(false);
        onListeningStateChange?.(false);
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      toast.error("Failed to start speech recognition.");
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      onListeningStateChange?.(false);
      toast.success("Voice recording complete.");
    }
  };

  return (
    <button
      type="button"
      onClick={toggleListening}
      className={`p-2 rounded-full border transition-all ${
        isListening
          ? "bg-red-50 text-red-600 border-red-200 animate-pulse dark:bg-red-950/20 dark:border-red-900/30"
          : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-800 dark:bg-slate-900 dark:border-slate-800 dark:hover:bg-slate-850 dark:hover:text-slate-200"
      }`}
      title={isListening ? "Stop listening" : "Start voice input"}
    >
      {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
    </button>
  );
}
