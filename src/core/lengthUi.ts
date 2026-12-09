import { create } from 'zustand';
import { setSnapStep } from './angleSnap';

/** Editor-only length settings. None of this is exported or saved in the project. */
interface LengthUi {
  snap: number;
  showLengths: boolean;
  /** Digits typed after the first point of a line (the length being typed). */
  buffer: string;
  /** Ask to confirm lengths before exporting. Turned off for the session by "Skip checks". */
  confirmExport: boolean;
  /** After the first point of a Line, open a small box to type its length. */
  promptAfterFirst: boolean;
  setPromptAfterFirst: (v: boolean) => void;
  verifiedHash: string;
  setSnap: (n: number) => void;
  setShowLengths: (v: boolean) => void;
  setBuffer: (s: string) => void;
  setConfirmExport: (v: boolean) => void;
  setVerified: (h: string) => void;
}

export const useLengthUi = create<LengthUi>((set) => ({
  snap: 45, showLengths: false, buffer: '', confirmExport: true, promptAfterFirst: false, verifiedHash: '',
  setPromptAfterFirst: (v) => set({ promptAfterFirst: v }),
  setSnap: (n) => { const v = Number.isFinite(n) && n >= 1 && n <= 180 ? n : 45; setSnapStep(v); set({ snap: v }); },
  setShowLengths: (v) => set({ showLengths: v }),
  setBuffer: (s) => set({ buffer: s }),
  setConfirmExport: (v) => set({ confirmExport: v }),
  setVerified: (h) => set({ verifiedHash: h }),
}));
