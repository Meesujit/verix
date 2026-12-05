import { create } from "zustand";
import type { VerixAnswer } from "@/lib/agent";

export interface AuditEntry {
  id: string;
  question: string;
  answer: VerixAnswer;
  toolCalls: { drugName: string }[];
  timestamp: number;
}

interface VerixStore {
  history: AuditEntry[];
  activeId: string | null;
  pushEntry: (entry: AuditEntry) => void;
  setActive: (id: string | null) => void;
  clear: () => void;
}

export const useVerixStore = create<VerixStore>((set) => ({
  history: [],
  activeId: null,
  pushEntry: (entry) =>
    set((state) => ({
      history: [entry, ...state.history].slice(0, 20),
      activeId: entry.id,
    })),
  setActive: (id) => set({ activeId: id }),
  clear: () => set({ history: [], activeId: null }),
}));
