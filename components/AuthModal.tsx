'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { hasSupabaseConfig } from '@/lib/supabase';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';

type AuthView = 'signin' | 'signup' | 'reset';

interface AuthModalProps {
  dark: boolean;
  onClose: () => void;
}

export default function AuthModal({ dark, onClose }: AuthModalProps) {
  const { user, signInWithEmail, signUpWithEmail, signInWithGoogle, resetPassword } =
    useAuth();

  const [view, setView] = useState<AuthView>('signin');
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
      setError('Enter your email address.');
      return;
    }
    if (view !== 'reset' && !password.trim()) {
      setError('Enter your password.');
      return;
    }
    if (view === 'signup' && password.length < 8) {
      setError('Use a password with at least 8 characters.');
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
    signin: 'Sign in',
    signup: 'Create account',
    reset: 'Reset password',
  };

  const SUBTITLE: Record<AuthView, string> = {
    signin: 'Keep your prayers and adhkār synced across devices.',
    signup: 'Your local records sync when you sign in.',
    reset: 'Enter your email to receive a reset link.',
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,28,26,0.56)] p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
      data-theme={dark ? 'onyx' : 'marble'}
    >
      <div
        className="pk-frame pk-frame--raised max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto text-ink"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        <div className="mb-[var(--space-5)] flex items-start justify-between gap-3 pb-[var(--space-3)] border-b border-vein">
          <div>
            <h2 id="auth-dialog-title" className="pk-display text-[28px] font-bold text-ink m-0">
              {TITLE[view]}
            </h2>
            <p className="mt-1 text-[13px] text-ink-subtle m-0">{SUBTITLE[view]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] -mt-2 -mr-2 place-items-center text-frame hover:text-lapis cursor-pointer"
          >
            <CloseOutlineIcon />
          </button>
        </div>

        {!hasSupabaseConfig && (
          <div className="mb-4 border-[1.5px] border-vein bg-bg-panel p-3 text-[13px] text-ink-muted">
            <p className="font-semibold text-ink m-0 mb-1">Cloud sync setup required</p>
            <p className="m-0">
              Add Supabase keys in <code className="text-[12px]">.env.local</code> to enable sync.
            </p>
          </div>
        )}

        {view !== 'reset' && (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading}
              className="pk-btn pk-btn--outline pk-btn--block mb-4 gap-3"
            >
              <GoogleIcon />
              <span>{googleLoading ? 'Redirecting…' : 'Continue with Google'}</span>
            </button>

            <div className="mb-4 flex items-center gap-3 text-ink-subtle">
              <div className="flex-1 border-t border-vein" />
              <span className="text-[13px]">or</span>
              <div className="flex-1 border-t border-vein" />
            </div>
          </>
        )}

        <div className="pk-field mb-3">
          <label htmlFor="auth-email-input">Email</label>
          <input
            id="auth-email-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            placeholder="name@example.com"
            autoComplete="email"
          />
        </div>

        {view !== 'reset' && (
          <div className="pk-field mb-4">
            <label htmlFor="auth-password-input">Password</label>
            <input
              id="auth-password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              placeholder={view === 'signup' ? 'At least 8 characters' : '••••••••'}
              autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
            />
            {view === 'signin' && (
              <button
                type="button"
                onClick={() => {
                  setView('reset');
                  clearMessages();
                }}
                className="pk-btn pk-btn--quiet self-start !py-1 !min-h-[var(--tap-min)] text-[13px]"
              >
                Forgot password?
              </button>
            )}
          </div>
        )}

        {error && (
          <p className="mb-3 text-[13px] font-semibold text-carnelian m-0" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="mb-3 text-[13px] font-semibold text-malachite m-0" role="status">
            {success}
          </p>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="pk-btn pk-btn--primary pk-btn--block"
        >
          {loading
            ? 'Please wait…'
            : view === 'signin'
              ? 'Sign in'
              : view === 'signup'
                ? 'Create account'
                : 'Send reset link'}
        </button>

        <div className="mt-4 text-center text-[14px] text-ink-muted">
          {view === 'signin' ? (
            <>
              No account yet?{' '}
              <button
                type="button"
                onClick={() => {
                  setView('signup');
                  clearMessages();
                }}
                className="pk-btn pk-btn--quiet !inline !py-0 !min-h-[var(--tap-min)] text-[14px]"
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setView('signin');
                  clearMessages();
                }}
                className="pk-btn pk-btn--quiet !inline !py-0 !min-h-[var(--tap-min)] text-[14px]"
              >
                Sign in
              </button>
            </>
          )}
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
