import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, Camera, ImagePlus, RefreshCw, RotateCcw, Check, X } from 'lucide-react';
import { Button } from '../ui';

export default function CameraCapture({
  isOpen,
  onClose,
  onCapture,
  onFallbackGallery,
  profileGuide = false,
}) {
  const prefersReducedMotion = useReducedMotion();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('user');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [capturedUrl, setCapturedUrl] = useState('');
  const [capturedFile, setCapturedFile] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    window.isSecureContext !== false;

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      if (capturedUrl) {
        URL.revokeObjectURL(capturedUrl);
        setCapturedUrl('');
        setCapturedFile(null);
      }
      setErrorMsg('');
      return undefined;
    }

    if (capturedUrl) return undefined;

    let cancelled = false;

    const startCamera = async () => {
      setErrorMsg('');
      setIsReady(false);

      if (!window.isSecureContext) {
        setErrorMsg('Camera requires a secure HTTPS connection (or localhost). Please choose a photo from your gallery.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg('Camera preview is not supported in this browser. Please choose a photo from your gallery.');
        return;
      }

      stopStream();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsReady(true);
        }

        // Check if device has multiple cameras
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        } catch {
          setHasMultipleCameras(false);
        }
      } catch (err) {
        if (cancelled) return;
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setErrorMsg('Camera permission was denied. Allow camera access or choose a photo from your gallery.');
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          setErrorMsg('No camera was found on this device. Please choose a photo from your gallery.');
        } else {
          setErrorMsg('Could not open camera. Please try choosing a photo from your gallery.');
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode, capturedUrl]);

  const handleShutter = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;

    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 720;

    const canvas = document.createElement('canvas');
    if (profileGuide) {
      // Center square crop for profile photos (final image NOT mirrored)
      const side = Math.min(vw, vh);
      const sx = (vw - side) / 2;
      const sy = (vh - side) / 2;
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, sx, sy, side, side, 0, 0, 512, 512);
    } else {
      canvas.width = vw;
      canvas.height = vh;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, vw, vh);
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const preview = URL.createObjectURL(blob);
        stopStream();
        setCapturedFile(file);
        setCapturedUrl(preview);
      },
      'image/jpeg',
      0.88
    );
  };

  const handleRetake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl('');
    setCapturedFile(null);
  };

  const handleUsePhoto = () => {
    if (!capturedFile) return;
    onCapture?.(capturedFile);
    onClose?.();
  };

  const handleNativeFallback = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onCapture?.(file);
      onClose?.();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] flex items-center justify-center sm:p-6" role="presentation">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          aria-hidden="true"
        />

        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Camera capture"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          className="relative z-10 flex h-full w-full flex-col bg-slate-950 text-white sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:overflow-hidden sm:rounded-3xl sm:border sm:border-white/15 sm:shadow-2xl"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
            <h2 className="text-sm font-bold tracking-wide">
              {profileGuide ? 'Take Profile Photo' : 'Take Photo'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close camera"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Preview Area */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black aspect-square sm:aspect-[4/3]">
            {errorMsg ? (
              <div className="p-6 text-center space-y-4 max-w-sm">
                <AlertCircle className="mx-auto h-10 w-10 text-amber-400" />
                <p className="text-sm text-slate-200 leading-relaxed">{errorMsg}</p>
                <div className="flex flex-col gap-2">
                  {onFallbackGallery && (
                    <Button
                      icon={ImagePlus}
                      onClick={() => {
                        onClose?.();
                        onFallbackGallery();
                      }}
                    >
                      Choose from Gallery
                    </Button>
                  )}
                  {!isSupported && (
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">
                      <Camera className="h-4 w-4" />
                      Open Device Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        onChange={handleNativeFallback}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>
            ) : capturedUrl ? (
              <img
                src={capturedUrl}
                alt="Captured preview"
                className={`h-full w-full ${profileGuide ? 'object-cover' : 'object-contain'}`}
              />
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`h-full w-full object-cover ${
                    facingMode === 'user' ? 'scale-x-[-1]' : ''
                  }`}
                />
                {profileGuide && isReady && (
                  <div
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <div className="h-[68%] aspect-square rounded-full border-2 border-white/85 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Controls Footer */}
          {!errorMsg && (
            <div className="flex items-center justify-center gap-4 px-5 py-5 border-t border-white/10 bg-slate-950">
              {capturedUrl ? (
                <>
                  <Button
                    variant="secondary"
                    icon={RotateCcw}
                    onClick={handleRetake}
                    className="flex-1 bg-white/10 text-white border-white/20 hover:bg-white/20"
                  >
                    Retake
                  </Button>
                  <Button variant="primary" icon={Check} onClick={handleUsePhoto} className="flex-1">
                    Use Photo
                  </Button>
                </>
              ) : (
                <div className="flex w-full items-center justify-around">
                  {onFallbackGallery ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose?.();
                        onFallbackGallery();
                      }}
                      aria-label="Choose from gallery"
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                    >
                      <ImagePlus className="h-5 w-5" />
                    </button>
                  ) : (
                    <span className="h-12 w-12" />
                  )}

                  {/* Shutter Button */}
                  <button
                    type="button"
                    disabled={!isReady}
                    onClick={handleShutter}
                    aria-label="Capture photo"
                    className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/25 transition-transform active:scale-90 disabled:opacity-40"
                  >
                    <span className="h-12 w-12 rounded-full bg-white" />
                  </button>

                  {/* Camera Switch (front/back) */}
                  {hasMultipleCameras ? (
                    <button
                      type="button"
                      onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
                      aria-label="Switch front or back camera"
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                    >
                      <RefreshCw className="h-5 w-5" />
                    </button>
                  ) : (
                    <span className="h-12 w-12" />
                  )}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
