import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload } from 'lucide-react';
import { Button } from './ui.jsx';

const MAX_WIDTH = 1280;

// Draws the capture time onto the photo itself. The server separately records its own timestamp.
async function stamp(source, width, height) {
  const scale = Math.min(1, MAX_WIDTH / width);
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(source, 0, 0, w, h);

  const text = new Date().toLocaleString();
  const size = Math.max(14, Math.round(w / 34));
  const pad = Math.round(size * 0.5);
  ctx.font = `600 ${size}px sans-serif`;
  const boxW = ctx.measureText(text).width + pad * 2;
  const boxH = size + pad * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, h - boxH, boxW, boxH);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pad, h - boxH / 2);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}

export default function CameraCapture({ onChange }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [live, setLive] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
  };

  useEffect(() => stopStream, []);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  useEffect(() => {
    if (live && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [live]);

  const finish = (blob) => {
    setPreview(URL.createObjectURL(blob));
    onChange(new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
  };

  const start = async () => {
    setError('');
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      setLive(true);
    } catch {
      setError('The camera is not available. Allow camera access, or upload a photo instead.');
    }
  };

  const snap = async () => {
    const v = videoRef.current;
    const blob = await stamp(v, v.videoWidth, v.videoHeight);
    stopStream();
    finish(blob);
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      finish(await stamp(bitmap, bitmap.width, bitmap.height));
    } catch {
      setError('That image could not be read. Try a JPEG or PNG photo.');
    }
  };

  const retake = () => {
    setPreview(null);
    onChange(null);
  };

  if (preview) {
    return (
      <div className="space-y-2">
        <img src={preview} alt="Your captured photo" className="max-h-64 w-full rounded-md border border-slate-200 object-contain" />
        <Button variant="secondary" size="sm" type="button" onClick={retake}>
          <RefreshCw className="h-4 w-4" /> Retake
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {live ? (
        <>
          <video ref={videoRef} muted playsInline className="max-h-64 w-full rounded-md bg-black object-contain" />
          <div className="flex gap-2">
            <Button type="button" onClick={snap}><Camera className="h-4 w-4" /> Take photo</Button>
            <Button type="button" variant="ghost" onClick={stopStream}>Cancel</Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={start}><Camera className="h-4 w-4" /> Open camera</Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-teal-600">
            <Upload className="h-4 w-4" /> Upload photo
            <input type="file" accept="image/*" capture="user" className="sr-only" onChange={onFile} />
          </label>
        </div>
      )}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
