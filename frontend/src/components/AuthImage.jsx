import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import api from '../services/api.js';
import { Modal } from './ui.jsx';

/** Photos live behind authentication, so they are fetched with the JWT and shown from a blob URL. */
export function AuthImage({ name, alt, className }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url;
    let active = true;
    api
      .get(`/attendance/photo/${name}`, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        url = URL.createObjectURL(res.data);
        setSrc(url);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [name]);

  if (failed) return <ImageOff className="h-5 w-5 text-slate-400" aria-label="Photo unavailable" />;
  if (!src) return <div className={`animate-pulse rounded bg-slate-200 ${className}`} />;
  return <img src={src} alt={alt} className={className} />;
}

export function PhotoThumb({ name, label }) {
  const [open, setOpen] = useState(false);
  if (!name) return null;
  return (
    <>
      <button onClick={() => setOpen(true)} className="overflow-hidden rounded border border-slate-200" aria-label={`View ${label} photo`}>
        <AuthImage name={name} alt={`${label} photo`} className="h-9 w-9 object-cover" />
      </button>
      <Modal open={open} title={`${label} photo`} onClose={() => setOpen(false)}>
        <AuthImage name={name} alt={`${label} photo`} className="w-full rounded" />
      </Modal>
    </>
  );
}
