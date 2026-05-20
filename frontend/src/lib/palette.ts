import type { ColorKey } from '../types';

export interface ColorTokens {
  headerBg: string;
  border: string;
  text: string;
  dot: string;
  hex: string;
}

export const PALETTE: Record<ColorKey, ColorTokens> = {
  slate:  { headerBg: 'bg-slate-50',   border: 'border-slate-300',   text: 'text-slate-700',   dot: 'bg-slate-400',   hex: '#94a3b8' },
  blue:   { headerBg: 'bg-blue-50',    border: 'border-blue-300',    text: 'text-blue-700',    dot: 'bg-blue-500',    hex: '#3b82f6' },
  green:  { headerBg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-700', dot: 'bg-emerald-500', hex: '#10b981' },
  amber:  { headerBg: 'bg-amber-50',   border: 'border-amber-300',   text: 'text-amber-700',   dot: 'bg-amber-500',   hex: '#f59e0b' },
  red:    { headerBg: 'bg-rose-50',    border: 'border-rose-300',    text: 'text-rose-700',    dot: 'bg-rose-500',    hex: '#f43f5e' },
  purple: { headerBg: 'bg-violet-50',  border: 'border-violet-300',  text: 'text-violet-700',  dot: 'bg-violet-500',  hex: '#8b5cf6' },
  pink:   { headerBg: 'bg-pink-50',    border: 'border-pink-300',    text: 'text-pink-700',    dot: 'bg-pink-500',    hex: '#ec4899' },
  teal:   { headerBg: 'bg-teal-50',    border: 'border-teal-300',    text: 'text-teal-700',    dot: 'bg-teal-500',    hex: '#14b8a6' },
};

export const COLOR_KEYS: ColorKey[] = ['slate', 'blue', 'green', 'amber', 'red', 'purple', 'pink', 'teal'];

export const METHOD_BADGE: Record<string, string> = {
  GET:    'bg-blue-100 text-blue-700',
  POST:   'bg-emerald-100 text-emerald-700',
  PUT:    'bg-amber-100 text-amber-700',
  DELETE: 'bg-rose-100 text-rose-700',
  PATCH:  'bg-violet-100 text-violet-700',
};
