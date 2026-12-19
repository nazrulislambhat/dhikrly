import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Changelog',
  description: 'Every version of Dhikrly: what was added, improved and removed, newest first.',
};

export default function ChangelogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
