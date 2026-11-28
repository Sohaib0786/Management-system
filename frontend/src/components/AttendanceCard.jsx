import { useState } from 'react';
import { LogIn, LogOut, TriangleAlert } from 'lucide-react';
import api, { errMsg } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Badge, Button, Card } from './ui.jsx';
import CameraCapture from './CameraCapture.jsx';
import { PhotoThumb } from './AuthImage.jsx';
import { fmtDuration, fmtTime } from '../utils/format.js';

/** Check-in with a timestamped photo, and the entry point to closing the day. */
export default function AttendanceCard({ att, onChanged, onCloseDay }) {
  const toast = useToast();
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const events = att.events;
  const lastIn = [...events].reverse().find((e) => e.type === 'in');
  const lastOut = [...events].reverse().find((e) => e.type === 'out');
  const checkedIn = att.state === 'in';

  const checkIn = async () => {
    const form = new FormData();
    form.append('photo', photo);
    setSaving(true);
    try {
      await api.post('/attendance/check-in', form);
      toast.success('Checked in. Your day is below.');
      setPhoto(null);
      setResetKey((k) => k + 1);
      onChanged();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      {checkedIn ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PhotoThumb name={lastIn?.photo} label="Check-in" />
            <div>
              <p className="flex items-center gap-2 font-medium text-slate-900">
                Checked in at <span className="tabular-nums">{fmtTime(lastIn?.at)}</span>
                <Badge tone="teal">On the clock</Badge>
              </p>
              <p className="text-sm text-slate-500">Today so far: {fmtDuration(att.minutes)}</p>
            </div>
          </div>
          <Button onClick={onCloseDay}><LogOut className="h-4 w-4" /> Close day and check out</Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <p className="font-medium text-slate-900">
              {lastOut ? `Checked out at ${fmtTime(lastOut.at)}. Total today: ${fmtDuration(att.minutes)}` : 'You have not checked in yet'}
            </p>
            <p className="text-sm text-slate-500">{lastOut ? 'Back at work? Check in again with a new photo.' : 'Take a photo to start your day. The time is stamped on it.'}</p>
          </div>
          <CameraCapture key={resetKey} onChange={setPhoto} />
          <Button onClick={checkIn} disabled={!photo} loading={saving}><LogIn className="h-4 w-4" /> Check in</Button>
        </div>
      )}
      {att.flags.length > 0 && (
        <p className="mt-3 flex items-center gap-2 text-sm text-amber-800"><TriangleAlert className="h-4 w-4" /> {att.flags.join(', ')} today</p>
      )}
    </Card>
  );
}
