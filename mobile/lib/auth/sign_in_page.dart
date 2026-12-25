import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'session.dart';

enum _Mode { signIn, signUp, reset }

/// Sign in, create an account or reset a password, with the same account as
/// the website. Email and password, or Google.
class SignInPage extends StatefulWidget {
  const SignInPage({super.key, required this.session});

  final AppSession session;

  @override
  State<SignInPage> createState() => _SignInPageState();
}

class _SignInPageState extends State<SignInPage> {
  bool _closed = false;

  @override
  void initState() {
    super.initState();
    // Google sign-in finishes outside this page: when the account comes back
    // signed in, close the form instead of leaving it showing.
    widget.session.addListener(_closeWhenSignedIn);
  }

  void _closeWhenSignedIn() {
    if (_closed || !mounted || !widget.session.signedIn) return;
    _closed = true;
    Navigator.of(context).maybePop();
  }

  final _email = TextEditingController();
  final _password = TextEditingController();
  _Mode _mode = _Mode.signIn;
  bool _busy = false;
  String? _error;
  String? _note;

  @override
  void dispose() {
    widget.session.removeListener(_closeWhenSignedIn);
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final email = _email.text.trim();
    if (email.isEmpty || !email.contains('@')) {
      setState(() => _error = 'Enter your email address.');
      return;
    }
    if (_mode != _Mode.reset && _password.text.length < 6) {
      setState(() => _error = 'Use a password of at least 6 characters.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
      _note = null;
    });
    try {
      switch (_mode) {
        case _Mode.signIn:
          await widget.session.signIn(email, _password.text);
          _closeWhenSignedIn();
        case _Mode.signUp:
          final confirm = await widget.session.signUp(email, _password.text);
          if (confirm) {
            setState(() => _note = 'Check your email for a link to confirm your address, then sign in.');
          } else if (mounted) {
            Navigator.of(context).pop();
          }
        case _Mode.reset:
          await widget.session.resetPassword(email);
          setState(() => _note = 'If there’s an account for $email, an email with a reset link is on its way.');
      }
    } on AuthException catch (e) {
      setState(() => _error = e.message);
    } on Object {
      setState(() => _error = 'Couldn’t reach Dhikrly. Check your connection and try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _google() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.session.signInWithGoogle();
    } on Object {
      setState(() => _error = 'Couldn’t open Google sign-in. Try email instead.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (title, action) = switch (_mode) {
      _Mode.signIn => ('Sign in', 'Sign in'),
      _Mode.signUp => ('Create your account', 'Create account'),
      _Mode.reset => ('Reset your password', 'Send reset link'),
    };
    InputDecoration field(String label) => InputDecoration(
      labelText: label,
      filled: true,
      fillColor: c.alt,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
        borderSide: BorderSide.none,
      ),
    );

    return Scaffold(
      appBar: AppBar(backgroundColor: c.bg, surfaceTintColor: c.bg, elevation: 0),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 40),
          children: [
            Semantics(
              header: true,
              child: Text(title, style: DhikrlyType.title.copyWith(color: c.ink)),
            ),
            const SizedBox(height: 8),
            Text(
              'Your prayers, adhkār and settings stay the same on your phone and on dhikrly.com.',
              style: DhikrlyType.body.copyWith(color: c.ink2),
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              textInputAction: _mode == _Mode.reset ? TextInputAction.done : TextInputAction.next,
              decoration: field('Email'),
            ),
            if (_mode != _Mode.reset) ...[
              const SizedBox(height: 12),
              TextField(
                controller: _password,
                obscureText: true,
                autofillHints: [_mode == _Mode.signUp ? AutofillHints.newPassword : AutofillHints.password],
                onSubmitted: (_) => _submit(),
                decoration: field('Password'),
              ),
            ],
            if (_error != null) ...[
              const SizedBox(height: 12),
              Semantics(
                liveRegion: true,
                child: Text(_error!, style: DhikrlyType.small.copyWith(color: c.danger)),
              ),
            ],
            if (_note != null) ...[
              const SizedBox(height: 12),
              Semantics(
                liveRegion: true,
                child: Text(_note!, style: DhikrlyType.small.copyWith(color: c.ink2)),
              ),
            ],
            const SizedBox(height: 20),
            SizedBox(
              height: 52,
              child: FilledButton(
                onPressed: _busy ? null : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: c.tint,
                  foregroundColor: c.onTint,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton)),
                  textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                ),
                child: Text(action),
              ),
            ),
            if (_mode != _Mode.reset) ...[
              const SizedBox(height: 12),
              SizedBox(
                height: 52,
                child: OutlinedButton(
                  onPressed: _busy ? null : _google,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: c.ink,
                    side: BorderSide(color: c.line2),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton)),
                    textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                  ),
                  child: const Text('Continue with Google'),
                ),
              ),
            ],
            const SizedBox(height: 20),
            for (final (mode, label) in [
              if (_mode != _Mode.signIn) (_Mode.signIn, 'I have an account'),
              if (_mode != _Mode.signUp) (_Mode.signUp, 'Create an account'),
              if (_mode != _Mode.reset) (_Mode.reset, 'Forgot your password?'),
            ])
              TextButton(
                onPressed: _busy
                    ? null
                    : () => setState(() {
                        _mode = mode;
                        _error = null;
                        _note = null;
                      }),
                style: TextButton.styleFrom(foregroundColor: c.tint, minimumSize: const Size.fromHeight(44)),
                child: Text(label, style: const TextStyle(fontWeight: FontWeight.w600)),
              ),
          ],
        ),
      ),
    );
  }
}
