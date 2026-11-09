import SettingsClient, { type SettingsTab } from './SettingsClient';
import { isOfflineQuranEnabled } from '@/lib/quran';

export type { UserProfileSettings, SettingsTab } from './SettingsClient';

interface SettingsPageProps {
  searchParams?: Promise<{ tab?: string | string[] }>;
}

const BASE_TABS = new Set<SettingsTab>([
  'all',
  'theme',
  'profile',
  'quran',
  'prayer',
  'sensory',
  'goals',
  'data',
]);

function resolveInitialTab(rawTab: string | string[] | undefined): SettingsTab {
  const candidate = Array.isArray(rawTab) ? rawTab[0] : rawTab;
  if (!candidate) return 'all';
  if (candidate === 'offline-quran') {
    return isOfflineQuranEnabled() ? 'offline-quran' : 'all';
  }
  return BASE_TABS.has(candidate as SettingsTab) ? (candidate as SettingsTab) : 'all';
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const resolvedParams = searchParams ? await searchParams : undefined;
  const initialTab = resolveInitialTab(resolvedParams?.tab);
  return <SettingsClient initialTab={initialTab} />;
}
