/**
 * Interface glyphs in the Dhikrly style: 24px grid, 1.75 stroke, round caps and
 * joins. They keep the names the app used before (X, Play, Copy…) so old screens
 * switch over by import. Icons that name a Dhikrly subject draw the DhikrlyIcon
 * for it. Arrows on links and decorative badges draw nothing: buttons say what
 * they do in words (design rules 1 and 6).
 */
import type { SVGProps } from 'react';
import { DhikrlyIcon, type DhikrlyIconName } from './DhikrlyIcon';

export type GlyphProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number | string; strokeWidth?: number | string };

function glyph(paths: string, name: string) {
  function Glyph({ size = 24, strokeWidth = 1.75, className, ...rest }: GlyphProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        {...rest}
        dangerouslySetInnerHTML={{ __html: paths }}
      />
    );
  }
  Glyph.displayName = name;
  return Glyph;
}

function alias(icon: DhikrlyIconName, name: string) {
  function Aliased({ size = 24, strokeWidth = 1.75, className }: GlyphProps) {
    return <DhikrlyIcon name={icon} size={typeof size === 'number' ? size : 24} strokeWidth={Number(strokeWidth)} className={className} />;
  }
  Aliased.displayName = name;
  return Aliased;
}

function nothing(name: string) {
  function Nothing(_props: GlyphProps) {
    void _props;
    return null;
  }
  Nothing.displayName = name;
  return Nothing;
}

export const X = glyph('<path d="M6 6l12 12M18 6 6 18"/>', 'X');
export const Check = glyph('<path d="m5 12.5 4.5 4.5L19 7"/>', 'Check');
export const CheckCircle2 = glyph('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="m8 12.3 2.8 2.8L16.3 9"/>', 'CheckCircle2');
export const Plus = glyph('<path d="M12 5v14M5 12h14"/>', 'Plus');
export const Minus = glyph('<path d="M5 12h14"/>', 'Minus');
export const ChevronDown = glyph('<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>', 'ChevronDown');
export const ChevronUp = glyph('<path d="m6.5 14.5 5.5-5.5 5.5 5.5"/>', 'ChevronUp');
export const ChevronLeft = glyph('<path d="M14.5 6.5 9 12l5.5 5.5"/>', 'ChevronLeft');
export const ChevronRight = glyph('<path d="m9.5 6.5 5.5 5.5-5.5 5.5"/>', 'ChevronRight');
export const Search = glyph('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', 'Search');
export const RotateCcw = glyph('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 4.5v4h4"/>', 'RotateCcw');
export const Undo2 = glyph('<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>', 'Undo2');
export const RefreshCw = glyph('<path d="M19.5 12A7.5 7.5 0 0 1 6 16.6M4.5 12A7.5 7.5 0 0 1 18 7.4"/><path d="M18.5 3.5v4h-4M5.5 20.5v-4h4"/>', 'RefreshCw');
export const Repeat2 = glyph('<path d="M5 10V8.5A2.5 2.5 0 0 1 7.5 6H19M16 3l3 3-3 3M19 14v1.5a2.5 2.5 0 0 1-2.5 2.5H5M8 21l-3-3 3-3"/>', 'Repeat2');
export const Play = glyph('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', 'Play');
export const Pause = glyph('<rect x="6.5" y="5.5" width="4" height="13" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5.5" width="4" height="13" rx="1.2" fill="currentColor" stroke="none"/>', 'Pause');
export const SkipBack = glyph('<path d="M18 6v12l-9-6zM6 6v12"/>', 'SkipBack');
export const SkipForward = glyph('<path d="M6 6v12l9-6zM18 6v12"/>', 'SkipForward');
export const Volume2 = glyph('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>', 'Volume2');
export const VolumeX = glyph('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>', 'VolumeX');
export const Copy = glyph('<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>', 'Copy');
export const Trash2 = glyph('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5"/>', 'Trash2');
export const Download = glyph('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>', 'Download');
export const Share2 = glyph('<path d="M12 4v11M7.5 8.5 12 4l4.5 4.5M5 13v6.5h14V13"/>', 'Share2');
export const Send = glyph('<path d="M4 12 20 4l-5 16-3.5-6.5z"/>', 'Send');
export const Save = glyph('<path d="M5 4.5h11l3 3v12H5z"/><path d="M8.5 4.5v4h6v-4M8.5 19.5v-5h7v5"/>', 'Save');
export const Pencil = glyph('<path d="M15.5 5.5 18.5 8.5 8.5 18.5H5.5v-3z"/>', 'Pencil');
export const Lock = glyph('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', 'Lock');
export const Eye = glyph('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>', 'Eye');
export const EyeOff = glyph('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><path d="M4 20 20 4"/>', 'EyeOff');
export const Maximize2 = glyph('<path d="M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5 13.5 10.5M4.5 19.5l6-6"/>', 'Maximize2');
export const Mail = glyph('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/>', 'Mail');
export const Info = glyph('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 11v5.5M12 7.8v.4"/>', 'Info');
export const AlertCircle = glyph('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 7.5v5.5M12 16v.4"/>', 'AlertCircle');
export const AlertTriangle = glyph('<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17v.4"/>', 'AlertTriangle');
export const HelpCircle = glyph('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.4M12 16.6v.4"/>', 'HelpCircle');
export const SlidersHorizontal = glyph('<path d="M4 7h8M16 7h4M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>', 'SlidersHorizontal');
export const Star = glyph('<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>', 'Star');
export const Bookmark = glyph('<path d="M6.5 4.5h11v15.5L12 16l-5.5 4z"/>', 'Bookmark');
export const Heart = glyph('<path d="M12 19.5S4 14.8 4 9.3A4 4 0 0 1 12 7.6a4 4 0 0 1 8 1.7c0 5.5-8 10.2-8 10.2Z"/>', 'Heart');
export const Command = glyph('<path d="M9 9V6.5A2.5 2.5 0 1 0 6.5 9H9Zm0 0v6m0-6h6m-6 6v2.5A2.5 2.5 0 1 1 6.5 15H9Zm0 0h6m0-6V6.5A2.5 2.5 0 1 1 17.5 9H15Zm0 0v6m0 0v2.5a2.5 2.5 0 1 0 2.5-2.5H15Z"/>', 'Command');
export const Smartphone = glyph('<rect x="6.5" y="3" width="11" height="18" rx="2.5"/><path d="M11 18h2"/>', 'Smartphone');
export const WifiOff = glyph('<path d="M4 4l16 16M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4.5-2.4M15 10.3a10 10 0 0 1 4 2.2M2 9a15 15 0 0 1 4-2.4M12 19.5v.4"/>', 'WifiOff');
export const Mic = glyph('<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3"/>', 'Mic');
export const Timer = glyph('<circle cx="12" cy="13" r="7.5"/><path d="M12 13V9M10 2.5h4"/>', 'Timer');
export const Clock = glyph('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 'Clock');
export const Clock3 = glyph('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12h4"/>', 'Clock3');
export const Navigation = glyph('<path d="M12 3.5 19 20l-7-3.5L5 20z"/>', 'Navigation');
export const LocateFixed = glyph('<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/>', 'LocateFixed');
export const Cloud = glyph('<path d="M7 18.5h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18.5Z"/>', 'Cloud');
export const CloudCheck = glyph('<path d="M7 18.5h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18.5Z"/><path d="m9.5 14 1.8 1.8L15 12"/>', 'CloudCheck');
export const HardDrive = glyph('<rect x="3.5" y="13" width="17" height="6.5" rx="2"/><path d="M5.5 13 8 5h8l2.5 8M16.5 16.3h.5"/>', 'HardDrive');

export const BookOpen = alias('book', 'BookOpen');
export const BookOpenText = alias('book', 'BookOpenText');
export const Landmark = alias('masjid', 'Landmark');
export const Compass = alias('qibla', 'Compass');
export const Bell = alias('bell', 'Bell');
export const BellRing = alias('bell', 'BellRing');
export const Sun = alias('dhuhr', 'Sun');
export const Sunrise = alias('sunrise', 'Sunrise');
export const Moon = alias('isha', 'Moon');
export const MoonStar = alias('night', 'MoonStar');
export const Calendar = alias('log', 'Calendar');
export const CalendarCheck = alias('log', 'CalendarCheck');
export const LineChart = alias('insights', 'LineChart');
export const Headphones = alias('ambient', 'Headphones');
export const CircleDot = alias('beads', 'CircleDot');
export const ListChecks = alias('log', 'ListChecks');
export const Scale = alias('zakat', 'Scale');
export const HandHeart = alias('hands', 'HandHeart');
export const HeartHandshake = alias('hands', 'HeartHandshake');
export const ShieldCheck = alias('halal', 'ShieldCheck');
export const Layers = alias('library', 'Layers');
export const Globe = alias('qibla', 'Globe');
export const UserRound = alias('key', 'UserRound');
export const Users = alias('hands', 'Users');
export const Footprints = alias('kaaba', 'Footprints');

export const ArrowRight = nothing('ArrowRight');
export const ArrowUpRight = nothing('ArrowUpRight');
export const Zap = nothing('Zap');
export const Crown = nothing('Crown');
export const Trophy = nothing('Trophy');
export const Award = nothing('Award');
export const Flame = nothing('Flame');
export const Coffee = nothing('Coffee');
export const Lightbulb = nothing('Lightbulb');
export const Cpu = nothing('Cpu');
export const Server = nothing('Server');
export const Car = nothing('Car');
export const Droplets = nothing('Droplets');
export const Ear = nothing('Ear');
export const Smile = nothing('Smile');
