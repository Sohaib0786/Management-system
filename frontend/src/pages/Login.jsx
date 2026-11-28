import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg, fieldErrors } from '../services/api.js';
import { Button, Field, inputCls } from '../components/ui.jsx';
import { homeFor } from '../components/ProtectedRoute.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError('');
    try {
      const u = await login(form.email, form.password);
      navigate(homeFor(u), { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(err.response?.status === 400 ? '' : errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between bg-ink-900 p-12 text-ink-300 lg:flex">
        <p className="text-xl font-semibold text-white">Dayline</p>
        <div>
          <p className="max-w-md text-3xl font-semibold leading-tight text-white">Start the day with a photo, end it with a plan for tomorrow.</p>
          <p className="mt-4 max-w-md text-sm">Tasks, attendance and points for your team, in one place.</p>
        </div>
        <p className="text-xs">Accounts are created by your manager.</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4" noValidate>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Sign in</h1>
            <p className="mt-1 text-sm text-slate-500">Use the email and password your manager gave you.</p>
          </div>
          {formError && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{formError}</p>}
          <Field label="Email" error={errors.email}>
            <input type="email" autoComplete="username" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </Field>
          <Field label="Password" error={errors.password}>
            <input type="password" autoComplete="current-password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </Field>
          <Button type="submit" loading={loading} className="w-full">Sign in</Button>
        </form>
      </div>
    </div>
  );
}
