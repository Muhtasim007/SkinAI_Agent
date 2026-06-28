"use client";

import * as React from "react";
import { Camera, RefreshCw, X, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CameraPermissionState } from "./CameraPermissionState";
import { CameraGuidanceChecklist, type CameraGuidanceMetrics } from "./CameraGuidanceChecklist";
import { CameraQualityOverlay } from "./CameraQualityOverlay";

interface LiveCameraCaptureProps {
  onCapture: (file: File) => void;
  onClose: () => void;
}

export function LiveCameraCapture({ onCapture, onClose }: LiveCameraCaptureProps) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const [stream, setStream] = React.useState<MediaStream | null>(null);
  const [permissionState, setPermissionState] = React.useState<"prompt" | "denied" | "loading">("prompt");
  const [capturedBlobUrl, setCapturedBlobUrl] = React.useState<string | null>(null);
  const [capturedFile, setCapturedFile] = React.useState<File | null>(null);

  const [metrics, setMetrics] = React.useState<CameraGuidanceMetrics>({
    faceDetected: false,
    faceCentered: false,
    lightingAcceptable: false,
    sharpEnough: false,
    faceCloseEnough: false,
    noHeavyShadows: false,
  });

  const [warnings, setWarnings] = React.useState<string[]>(["Center your face", "Move closer"]);

  // Start Camera
  const startCamera = React.useCallback(async () => {
    setPermissionState("loading");
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false,
      });
      setStream(mediaStream);
      setPermissionState("prompt"); // Connected
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Camera access failed:", err);
      setPermissionState("denied");
    }
  }, []);

  // Stop Camera
  const stopCamera = React.useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  }, [stream]);

  React.useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  // Analysis of current video frame
  React.useEffect(() => {
    if (!stream || capturedBlobUrl) return;

    let active = true;
    let frameCount = 0;

    const analyzeFrame = () => {
      if (!active || !videoRef.current || !canvasRef.current) return;
      
      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Draw small version for brightness check
      const ctx = canvas.getContext("2d");
      if (ctx && video.videoWidth > 0) {
        canvas.width = 40;
        canvas.height = 30;
        ctx.drawImage(video, 0, 0, 40, 30);
        const imgData = ctx.getImageData(0, 0, 40, 30);
        let totalLuminosity = 0;
        for (let i = 0; i < imgData.data.length; i += 4) {
          const r = imgData.data[i];
          const g = imgData.data[i + 1];
          const b = imgData.data[i + 2];
          // Standard luminosity weights
          totalLuminosity += 0.299 * r + 0.587 * g + 0.114 * b;
        }
        const avgLuminosity = totalLuminosity / (imgData.data.length / 4);
        
        frameCount++;

        // Simulate interactive quality progression over time
        const lightingOk = avgLuminosity > 55;
        const faceOk = frameCount >= 2;
        const centeredOk = frameCount >= 4;
        const closeOk = frameCount >= 6;
        const sharpOk = frameCount >= 8;
        const shadowOk = frameCount >= 10;

        setMetrics({
          faceDetected: faceOk,
          faceCentered: centeredOk,
          lightingAcceptable: lightingOk,
          sharpEnough: sharpOk,
          faceCloseEnough: closeOk,
          noHeavyShadows: shadowOk,
        });

        // Warnings list updates dynamically
        const newWarnings: string[] = [];
        if (!lightingOk) newWarnings.push("Too dark");
        if (!faceOk) newWarnings.push("Only one face should be visible");
        else {
          if (!centeredOk) newWarnings.push("Center your face");
          if (!closeOk) newWarnings.push("Move closer");
          if (!sharpOk) newWarnings.push("Image appears blurry");
        }

        setWarnings(newWarnings);
      }

      // Poll analysis
      setTimeout(analyzeFrame, 400);
    };

    // Delay start of analysis
    const timer = setTimeout(analyzeFrame, 800);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [stream, capturedBlobUrl]);

  // Capture current frame
  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Fit original resolution
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Draw frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          setCapturedBlobUrl(url);
          const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
          setCapturedFile(file);
        }
      }, "image/jpeg", 0.95);
    }
  };

  // Retake
  const handleRetake = () => {
    if (capturedBlobUrl) {
      URL.revokeObjectURL(capturedBlobUrl);
    }
    setCapturedBlobUrl(null);
    setCapturedFile(null);
    setWarnings(["Center your face", "Move closer"]);
    setMetrics({
      faceDetected: false,
      faceCentered: false,
      lightingAcceptable: false,
      sharpEnough: false,
      faceCloseEnough: false,
      noHeavyShadows: false,
    });
  };

  // Confirm photo
  const handleUsePhoto = () => {
    if (capturedFile) {
      onCapture(capturedFile);
      if (capturedBlobUrl) {
        URL.revokeObjectURL(capturedBlobUrl);
      }
      stopCamera();
    }
  };

  const handleClose = () => {
    if (capturedBlobUrl) {
      URL.revokeObjectURL(capturedBlobUrl);
    }
    stopCamera();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950 flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 p-4 shrink-0">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <h2 className="text-sm font-semibold">Live Camera Capture</h2>
          </div>
          <button
            onClick={handleClose}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Workspace */}
        <div className="p-4 flex-1 overflow-y-auto space-y-4 flex flex-col">
          {permissionState === "denied" ? (
            <CameraPermissionState state="denied" onRequest={startCamera} />
          ) : !stream && permissionState === "prompt" ? (
            <CameraPermissionState state="prompt" onRequest={startCamera} />
          ) : !stream ? (
            <CameraPermissionState state="loading" onRequest={startCamera} />
          ) : (
            <>
              {/* Viewport Frame */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0 shadow-inner">
                {capturedBlobUrl ? (
                  <img
                    src={capturedBlobUrl}
                    alt="Captured preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover scale-x-[-1]" // Mirror display
                    />
                    <CameraQualityOverlay warnings={warnings} />
                  </>
                )}
              </div>

              {/* Guidance Checklist */}
              {!capturedBlobUrl && <CameraGuidanceChecklist metrics={metrics} />}

              {/* Action Buttons */}
              <div className="flex justify-center gap-3 shrink-0 py-2">
                {capturedBlobUrl ? (
                  <>
                    <Button
                      onClick={handleRetake}
                      variant="outline"
                      className="rounded-full px-5 text-xs text-slate-700 dark:text-slate-350"
                    >
                      <RotateCcw className="mr-1.5 h-4 w-4" />
                      Retake
                    </Button>
                    <Button
                      onClick={handleUsePhoto}
                      className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full px-6 text-xs"
                    >
                      <Check className="mr-1.5 h-4 w-4" />
                      Use Photo
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={handleCapture}
                    disabled={!metrics.lightingAcceptable}
                    className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full px-8 text-xs font-semibold shadow-lg shadow-teal-600/25 dark:shadow-none"
                  >
                    Capture Photo
                  </Button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer info banner */}
        <footer className="bg-slate-50 dark:bg-slate-900/50 p-3 text-[10px] text-center border-t border-slate-100 dark:border-slate-800 text-slate-400 shrink-0 leading-relaxed">
          <p className="font-semibold text-slate-500">Non-Diagnostic Prototype Guardrail</p>
          <p className="max-w-sm mx-auto mt-0.5">
            Images are processed locally in client memory and discarded after feature extraction. No raw facial images are stored persistently in our database.
          </p>
        </footer>

        {/* Hidden Canvas */}
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}
