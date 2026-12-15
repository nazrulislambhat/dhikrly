'use client';

import { useCallback } from 'react';
import { useToast as useAstryxToast } from '@astryxdesign/core/Toast';

/** Shows a short confirmation through the Astryx toast viewport in AppShell. */
export function useToast() {
  const toast = useAstryxToast();
  const showToast = useCallback((body: string) => toast({ body }), [toast]);
  return { showToast };
}
