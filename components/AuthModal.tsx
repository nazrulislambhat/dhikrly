'use client';

import { useEffect, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Divider } from '@astryxdesign/core/Divider';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useAuth } from '@/hooks/useAuth';
import { hasSupabaseConfig } from '@/lib/supabase';

type AuthView = 'signin' | 'signup' | 'reset';

interface AuthModalProps {
  /** Kept for existing callers; the dialog follows the theme on its own. */
  dark?: boolean;
  onClose: () => void;
}

const TITLE: Record<AuthView, string> = {
  signin: 'Sign in',
  signup: 'Create an account',
  reset: 'Reset your password',
};

const SUBTITLE: Record<AuthView, string> = {
  signin: 'Sync your prayers, adhkār and progress across your devices',
  signup: 'Your progress syncs to every device you sign in on',
  reset: 'We’ll email you a link to set a new password',
};

const SUBMIT: Record<AuthView, string> = {
  signin: 'Sign in',
  signup: 'Create account',
  reset: 'Send reset link',
};

/** Sign in, sign up or reset a password. Mounted by the caller while open. */
export default function AuthModal({ onClose }: AuthModalProps) {
  const { user, signInWithEmail, signUpWithEmail, signInWithGoogle, resetPassword } = useAuth();

  const [view, setView] = useState<AuthView>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) onClose();
  }, [user, onClose]);

  const clearMessages = () => {
    setError('');
    setSuccess('');
    setEmailError('');
    setPasswordError('');
  };

  const switchTo = (next: AuthView) => {
    setView(next);
    clearMessages();
  };

  const handleSubmit = async () => {
    clearMessages();
    if (!email.trim()) {
      setEmailError('Enter your email');
      return;
    }
    if (view !== 'reset' && !password.trim()) {
      setPasswordError('Enter your password');
      return;
    }
    if (view === 'signup' && password.length < 8) {
      setPasswordError('Use at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      if (view === 'signin') {
        const { error } = await signInWithEmail(email, password);
        if (error) {
          setError(error.message);
          return;
        }
        onClose();
      } else if (view === 'signup') {
        const { error } = await signUpWithEmail(email, password);
        if (error) {
          setError(error.message);
          return;
        }
        setSuccess('Check your email for a confirmation link.');
      } else {
        const { error } = await resetPassword(email);
        if (error) {
          setError(error.message);
          return;
        }
        setSuccess('Reset link sent. Check your email.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    clearMessages();
    const { error } = await signInWithGoogle();
    if (error) {
      setError(error.message);
      setGoogleLoading(false);
    }
    // On success the page redirects to Google.
  };

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
      width={400}
    >
      <Layout
        header={<DialogHeader title={TITLE[view]} subtitle={SUBTITLE[view]} onOpenChange={() => onClose()} />}
        content={
          <LayoutContent>
            <VStack gap={4}>
              {!hasSupabaseConfig ? (
                <Banner
                  status="warning"
                  collapsible={false}
                  title="Accounts aren’t available on this build"
                  description="Everything you do is still saved on this device."
                />
              ) : null}

              {view !== 'reset' ? (
                <>
                  <Button
                    label={googleLoading ? 'Opening Google' : 'Continue with Google'}
                    variant="secondary"
                    width="100%"
                    icon={<GoogleIcon />}
                    isLoading={googleLoading}
                    onClick={() => void handleGoogle()}
                  />
                  <Divider label="or with email" />
                </>
              ) : null}

              <TextInput
                type="email"
                label="Email"
                value={email}
                onChange={setEmail}
                onEnter={() => void handleSubmit()}
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                hasAutoFocus
                status={emailError ? { type: 'error', message: emailError } : undefined}
              />

              {view !== 'reset' ? (
                <VStack gap={1}>
                  <TextInput
                    type="password"
                    label="Password"
                    description={view === 'signup' ? 'At least 8 characters' : undefined}
                    value={password}
                    onChange={setPassword}
                    onEnter={() => void handleSubmit()}
                    autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
                    status={passwordError ? { type: 'error', message: passwordError } : undefined}
                  />
                  {view === 'signin' ? (
                    <HStack hAlign="end">
                      <Button label="Forgot password?" variant="ghost" size="sm" onClick={() => switchTo('reset')} />
                    </HStack>
                  ) : null}
                </VStack>
              ) : null}

              {error ? <Banner status="error" collapsible={false} title={error} /> : null}
              {success ? <Banner status="success" collapsible={false} title={success} /> : null}

              <Button
                label={SUBMIT[view]}
                variant="primary"
                width="100%"
                isLoading={loading}
                onClick={() => void handleSubmit()}
              />

              <HStack gap={1} hAlign="center" vAlign="center">
                <Text color="secondary">
                  {view === 'signin' ? 'New to Dhikrly?' : 'Already have an account?'}
                </Text>
                <Button
                  label={view === 'signin' ? 'Create an account' : 'Sign in'}
                  variant="ghost"
                  size="sm"
                  onClick={() => switchTo(view === 'signin' ? 'signup' : 'signin')}
                />
              </HStack>
            </VStack>
          </LayoutContent>
        }
      />
    </Dialog>
  );
}

/** Google's "G", in its required brand colours. */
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
