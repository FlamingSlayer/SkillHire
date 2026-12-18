import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Video, Square, Play, RotateCcw, Check, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ScreenRecorder({ onVideoReady, onRecordingComplete }) {
  const [recordingState, setRecordingState] = useState('idle'); // 'idle' | 'recording' | 'recorded'
  const [recordingTime, setRecordingTime] = useState(0);
  const [videoBlobUrl, setVideoBlobUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const recordingTimeRef = useRef(0);
  const videoBlobUrlRef = useRef(null);

  const notifyParent = onVideoReady || onRecordingComplete;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (videoBlobUrlRef.current) {
        URL.revokeObjectURL(videoBlobUrlRef.current);
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        return toast.error('Screen recording is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'browser' },
        audio: true,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        if (videoBlobUrlRef.current) {
          URL.revokeObjectURL(videoBlobUrlRef.current);
        }
        const url = URL.createObjectURL(blob);
        videoBlobUrlRef.current = url;
        setVideoBlobUrl(url);
        setRecordingState('recorded');

        const finalDuration = recordingTimeRef.current;

        // Convert small webm to base64 data URL for easy storage
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          if (notifyParent) {
            notifyParent({
              url: reader.result,
              previewUrl: url,
              durationSeconds: finalDuration,
              type: 'video',
              label: `Screen Demo (${finalDuration}s)`,
            });
          }
        };

        toast.success('Screen recording completed and attached to deliverables.');
      };

      // Handle user stopping screen share from browser banner
      stream.getVideoTracks()[0].onended = () => {
        stopRecording();
      };

      mediaRecorder.start(1000);
      setRecordingState('recording');
      recordingTimeRef.current = 0;
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const next = prev + 1;
          recordingTimeRef.current = next;
          if (prev >= 180) {
            // Auto stop at 3 minutes
            stopRecording();
            return prev;
          }
          return next;
        });
      }, 1000);

      toast.success('Recording started! Demonstrate your working solution.');
    } catch (err) {
      if (err.name !== 'NotAllowedError') {
        toast.error('Could not start screen capture: ' + err.message);
      }
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
  };

  const resetRecording = () => {
    if (videoBlobUrlRef.current) {
      URL.revokeObjectURL(videoBlobUrlRef.current);
      videoBlobUrlRef.current = null;
    }
    setRecordingState('idle');
    setVideoBlobUrl(null);
    recordingTimeRef.current = 0;
    setRecordingTime(0);
    if (notifyParent) notifyParent(null);
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <div className="p-3.5 rounded-xl border border-border bg-card/60 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <Video size={16} />
          </span>
          <div>
            <h4 className="text-xs font-semibold text-foreground">
              Loom-Style Screen Demo Recorder
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Record a 1-minute walkthrough video of your running code or UI fix.
            </p>
          </div>
        </div>

        {recordingState === 'recording' && (
          <Badge className="bg-rose-500/20 text-rose-400 border-rose-500/30 gap-1.5 text-xs font-mono animate-pulse">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            REC {formatTime(recordingTime)}
          </Badge>
        )}
      </div>

      {recordingState === 'idle' && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={startRecording}
          className="w-full gap-2 text-xs border-dashed border-primary/40 hover:bg-primary/10 hover:border-primary"
        >
          <Video size={14} className="text-primary" />
          <span>Record Live Screen Demo</span>
        </Button>
      )}

      {recordingState === 'recording' && (
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-rose-950/20 border border-rose-500/30">
          <span className="text-xs text-rose-300 font-medium">
            Recording screen... Speak or demonstrate the working deliverable.
          </span>
          <Button
            type="button"
            size="sm"
            onClick={stopRecording}
            className="h-7 text-xs gap-1.5 bg-rose-600 hover:bg-rose-500 text-white font-medium"
          >
            <Square size={12} />
            Stop & Save
          </Button>
        </div>
      )}

      {recordingState === 'recorded' && (
        <div className="space-y-2">
          {videoBlobUrl && (
            <video
              src={videoBlobUrl}
              controls
              className="w-full max-h-48 rounded-lg bg-black object-contain border border-border"
            />
          )}
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-emerald-400 font-medium flex items-center gap-1">
              <Check size={14} /> Screen Demo Recorded ({formatTime(recordingTime)})
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={resetRecording}
              className="h-6 text-[11px] text-muted-foreground hover:text-foreground gap-1"
            >
              <RotateCcw size={11} /> Re-record
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
