import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, RotateCcw, Square, Trash2, AlertCircle } from 'lucide-react';
import { Button } from '../ui';

const MAX_SECONDS = 180; // 3 minutes

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function AudioRecorder({ onAudioChange, disabled = false }) {
  const [supported] = useState(
    () => typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
  );
  const [status, setStatus] = useState('idle'); // 'idle' | 'recording' | 'paused' | 'recorded'
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopTimer();
      stopTracks();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startTimer = () => {
    stopTimer();
    timerRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev + 1 >= MAX_SECONDS) {
          recorderRef.current?.stop();
          return MAX_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const handleStart = async () => {
    setErrorMsg('');
    if (!supported) {
      setErrorMsg('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
      const recorder = new MediaRecorder(stream, chosenMime ? { mimeType: chosenMime } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stopTimer();
        stopTracks();
        const blobMime = recorder.mimeType || 'audio/webm';
        const baseMime = blobMime.split(';')[0];
        const ext = baseMime.includes('ogg') ? 'ogg' : baseMime.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(chunksRef.current, { type: baseMime });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setStatus('recorded');
        const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type: baseMime });
        onAudioChange?.(file);
      };

      setSeconds(0);
      recorder.start(250);
      setStatus('recording');
      startTimer();
    } catch (err) {
      stopTracks();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setErrorMsg(
          'Microphone permission was denied. Please allow mic access in your browser settings to record a voice note.'
        );
      } else {
        setErrorMsg('Could not start microphone. Please check your audio device and try again.');
      }
    }
  };

  const handlePauseToggle = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (status === 'recording') {
      rec.pause();
      stopTimer();
      setStatus('paused');
    } else if (status === 'paused') {
      rec.resume();
      startTimer();
      setStatus('recording');
    }
  };

  const handleStop = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleDelete = () => {
    stopTimer();
    stopTracks();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl('');
    setSeconds(0);
    setStatus('idle');
    setErrorMsg('');
    onAudioChange?.(null);
  };

  if (!supported) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/75 p-3.5 text-xs text-amber-800">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <p>
          Voice recording is not supported in this browser. You can still submit your doubt with
          text and images.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-2xl border border-blue-100/90 bg-blue-50/55 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
          Voice Note (Optional &middot; Max 3 min)
        </span>
        <span className="text-xs font-semibold tabular-nums text-slate-600">
          {formatTime(seconds)} / {formatTime(MAX_SECONDS)}
        </span>
      </div>

      {status === 'idle' && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={Mic}
            disabled={disabled}
            onClick={handleStart}
          >
            Record Voice Note
          </Button>
          <span className="text-xs text-slate-500">Explain your doubt in your own voice.</span>
        </div>
      )}

      {(status === 'recording' || status === 'paused') && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full bg-rose-500 text-white shadow-md ${
                status === 'recording' ? 'animate-pulse' : 'opacity-70'
              }`}
              aria-hidden="true"
            >
              <Mic className="h-5 w-5" />
            </span>

            {/* Simple animated waveform bars */}
            <div className="flex items-center gap-1 h-7" aria-hidden="true">
              {[10, 18, 12, 22, 16, 20, 11].map((h, i) => (
                <span
                  key={i}
                  style={{ height: status === 'recording' ? `${h}px` : '6px' }}
                  className={`w-1 rounded-full bg-blue-500 transition-all duration-300 ${
                    status === 'recording' ? 'animate-pulse' : 'opacity-50'
                  }`}
                />
              ))}
            </div>

            <span className="text-xs font-semibold text-slate-700">
              {status === 'recording' ? 'Recording...' : 'Paused'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={status === 'recording' ? Pause : Play}
              onClick={handlePauseToggle}
            >
              {status === 'recording' ? 'Pause' : 'Resume'}
            </Button>
            <Button type="button" variant="danger" size="sm" icon={Square} onClick={handleStop}>
              Stop
            </Button>
          </div>
        </div>
      )}

      {status === 'recorded' && audioUrl && (
        <div className="space-y-3">
          <audio controls src={audioUrl} className="w-full h-10" aria-label="Voice note preview" />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              disabled={disabled}
              onClick={() => {
                handleDelete();
                setTimeout(handleStart, 50);
              }}
            >
              Re-record
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={Trash2}
              disabled={disabled}
              onClick={handleDelete}
              className="text-rose-600 hover:bg-rose-50"
            >
              Remove
            </Button>
          </div>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-rose-600 flex items-start gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </p>
      )}
    </div>
  );
}
