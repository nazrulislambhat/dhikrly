'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { hasSupabaseConfig } from '@/lib/supabase';
import { KhatamStar } from '@/components/zellige/KhatamStar';

type AuthView = 'signin' | 'signup' | 'reset';

interface AuthModalProps {
  dark: boolean;
  initialView?: AuthView;
  onClose: () => void;
}

export default function AuthModal({ initialView = 'signin', onClose }: AuthModalProps) {
  const { user, signInWithEmail, signUpWithEmail, signInWithGoogle, resetPassword } =
    useAuth();

  const [view, setView] = useState<AuthView>(initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      onClose();
    }
  }, [user, onClose]);

  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    if (view !== 'reset' && !password.trim()) {
      setError('Password is required');
      return;
    }
    if (view === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    clearMessages();

    try {
      if (view === 'signin') {
        const { error: err } = await signInWithEmail(email, password);
        if (err) {
          setError(err.message);
          return;
        }
        onClose();
      } else if (view === 'signup') {
        const { error: err } = await signUpWithEmail(email, password);
        if (err) {
          setError(err.message);
          return;
        }
        setSuccess('Check your email for a confirmation link.');
      } else if (view === 'reset') {
        const { error: err } = await resetPassword(email);
        if (err) {
          setError(err.message);
          return;
        }
        setSuccess('Password reset link sent. Check your email.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    clearMessages();
    const { error: err } = await signInWithGoogle();
    if (err) {
      setError(err.message);
      setGoogleLoading(false);
    }
  };

  const TITLE: Record<AuthView, string> = {
    signin: 'Sign in to Dhikrly',
    signup: 'Create your free account',
    reset: 'Reset password',
  };

  const SUBTITLE: Record<AuthView, string> = {
    signin: 'Save your prayers, Qur’ān bookmarks, and tasbīḥ counts across your devices.',
    signup: 'Back up your daily progress and keep all your devices in sync.',
    reset: 'We’ll send a reset link to your email.',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={TITLE[view]}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-[22px] border border-hairline bg-tile p-6 shadow-dialog">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <KhatamStar state="next" size={26} className="mb-3" />
            <h2 className="font-display text-2xl font-bold text-ink">{TITLE[view]}</h2>
            <p className="mt-1 text-xs text-ink-2 leading-relaxed">{SUBTITLE[view]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full bg-page text-ink-2 hover:text-ink cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!hasSupabaseConfig && (
          <div className="mb-4 rounded-[14px] border border-saffron/45 bg-saffron-soft p-3 text-xs text-ink leading-relaxed">
            <p className="font-semibold mb-0.5">Cloud sync setup required</p>
            Add Supabase credentials in <code className="font-mono">.env.local</code> to enable cloud sync.
          </div>
        )}

        {view !== 'reset' && (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading}
              className="z-pill z-pill-ghost mb-4 w-full h-11 justify-center text-sm disabled:opacity-60"
            >
              <GoogleIcon />
              <span>{googleLoading ? 'Redirecting…' : 'Continue with Google'}</span>
            </button>

            <div className="mb-4 flex items-center gap-3 text-ink-3">
              <div className="flex-1 border-t border-hairline" />
              <span className="text-[11px] uppercase tracking-wider">or</span>
              <div className="flex-1 border-t border-hairline" />
            </div>
          </>
        )}

        <div className="mb-3">
          <label className="mb-1 block text-xs font-medium text-ink-2">Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleSubmit()}
            placeholder="you@example.com"
            autoComplete="email"
            className="w-full rounded-[12px] border border-hairline bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
          />
        </div>

        {view !== 'reset' && (
          <div className="mb-4">
            <label className="mb-1 block text-xs font-medium text-ink-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSubmit()}
              placeholder={view === 'signup' ? 'Min. 8 characters' : '••••••••'}
              autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
              className="w-full rounded-[12px] border border-hairline bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-cobalt"
            />
            {view === 'signin' && (
              <button
                type="button"
                onClick={() => {
                  setView('reset');
                  clearMessages();
                }}
                className="mt-1.5 text-xs text-cobalt hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-[12px] border border-garnet/35 bg-garnet-soft px-3 py-2 text-xs text-garnet">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-3 rounded-[12px] border border-mint/45 bg-cobalt-soft px-3 py-2 text-xs text-mint-ink">
            {success}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={loading}
          className="z-pill z-pill-primary w-full h-11 justify-center text-sm disabled:opacity-60"
        >
          {loading
            ? 'Please wait…'
            : view === 'signin'
              ? 'Sign in'
              : view === 'signup'
                ? 'Create account'
                : 'Send reset link'}
        </button>

        <div className="mt-4 flex items-center justify-between text-xs text-ink-2">
          <div>
            {view === 'signin' ? (
              <button
                type="button"
                onClick={() => {
                  setView('signup');
                  clearMessages();
                }}
                className="text-cobalt font-medium hover:underline cursor-pointer"
              >
                Create account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setView('signin');
                  clearMessages();
                }}
                className="text-cobalt font-medium hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-ink-3 hover:text-ink font-medium cursor-pointer"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
