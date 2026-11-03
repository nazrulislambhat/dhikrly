'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  evaluateRecitation,
  normalizeArabic,
  type RecitationMatchResult,
} from '@/lib/arabicNormalizer';

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface UseQuranVoiceRecognitionOptions {
  language?: string; // Default: 'ar-SA'
  accuracyThreshold?: number; // Default: 0.7 (70% word match)
  onVerseMatched?: (result: RecitationMatchResult) => void;
}

export function useQuranVoiceRecognition(options: UseQuranVoiceRecognitionOptions = {}) {
  const {
    language = 'ar-SA',
    accuracyThreshold = 0.7,
    onVerseMatched,
  } = options;

  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [matchResult, setMatchResult] = useState<RecitationMatchResult | null>(null);
  const [currentTargetVerse, setCurrentTargetVerse] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const shouldListenRef = useRef(false);
  const currentTargetRef = useRef<string | null>(null);
  const onMatchedRef = useRef(onVerseMatched);

  useEffect(() => {
    onMatchedRef.current = onVerseMatched;
  }, [onVerseMatched]);

  useEffect(() => {
    currentTargetRef.current = currentTargetVerse;
  }, [currentTargetVerse]);

  // Check Web Speech API availability
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setIsSupported(Boolean(SpeechRecognition));
    }
  }, []);

  const evaluateCurrentText = useCallback(
    (spoken: string) => {
      const target = currentTargetRef.current;
      if (!target || !spoken.trim()) return null;

      const result = evaluateRecitation(spoken, target, accuracyThreshold);
      setMatchResult(result);

      if (result.isMatch && onMatchedRef.current) {
        onMatchedRef.current(result);
      }
      return result;
    },
    [accuracyThreshold]
  );

  const startListening = useCallback(
    (targetVerseArabic?: string) => {
      if (typeof window === 'undefined') return;

      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SpeechRecognition) {
        setError('Voice speech recognition is not supported in this browser. Please use Chrome, Safari, or Edge.');
        return;
      }

      setError(null);
      setTranscript('');
      setInterimText('');
      setMatchResult(null);

      if (targetVerseArabic) {
        setCurrentTargetVerse(targetVerseArabic);
        currentTargetRef.current = targetVerseArabic;
      }

      shouldListenRef.current = true;

      try {
        if (recognitionRef.current) {
          recognitionRef.current.abort();
        }

        const recognition = new SpeechRecognition();
        recognition.lang = language;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 3;

        recognition.onstart = () => {
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let finalAccumulated = '';
          let interimAccumulated = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const resultItem = event.results[i];
            const text = resultItem[0].transcript;
            if (resultItem.isFinal) {
              finalAccumulated += ' ' + text;
            } else {
              interimAccumulated += ' ' + text;
            }
          }

          setTranscript((prev) => {
            const next = (prev + finalAccumulated).trim();
            const fullSpoken = (next + ' ' + interimAccumulated).trim();
            evaluateCurrentText(fullSpoken);
            return next;
          });

          setInterimText(interimAccumulated.trim());
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          if (event.error === 'no-speech') {
            // Normal silence interval; ignore
            return;
          }
          if (event.error === 'not-allowed') {
            setError('Microphone permission was denied. Please allow microphone access to use voice recitation.');
            setIsListening(false);
            shouldListenRef.current = false;
            return;
          }
          setError(`Microphone error: ${event.error}`);
        };

        recognition.onend = () => {
          // If the user hasn't explicitly stopped, restart recognition
          if (shouldListenRef.current) {
            try {
              recognition.start();
            } catch {
              setIsListening(false);
            }
          } else {
            setIsListening(false);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not activate microphone';
        setError(msg);
        setIsListening(false);
        shouldListenRef.current = false;
      }
    },
    [language, evaluateCurrentText]
  );

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
    }
  }, []);

  const resetTarget = useCallback((targetVerseArabic: string) => {
    setCurrentTargetVerse(targetVerseArabic);
    currentTargetRef.current = targetVerseArabic;
    setTranscript('');
    setInterimText('');
    setMatchResult(null);
  }, []);

  // Clean up recognition instance on unmount
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    interimText,
    error,
    matchResult,
    currentTargetVerse,
    startListening,
    stopListening,
    resetTarget,
  };
}
