import { useVerixStore } from "@/lib/store";
import type { AuditEntry } from "@/lib/store";

function makeEntry(id: string): AuditEntry {
  return {
    id,
    question: `question ${id}`,
    answer: { answer: "a", safetyFlag: "none", citations: [] },
    toolCalls: [],
    timestamp: Date.now(),
  };
}

describe("useVerixStore", () => {
  beforeEach(() => {
    useVerixStore.getState().clear();
  });

  it("pushes a new entry to the front and makes it active", () => {
    useVerixStore.getState().pushEntry(makeEntry("1"));
    useVerixStore.getState().pushEntry(makeEntry("2"));

    const state = useVerixStore.getState();
    expect(state.history.map((e) => e.id)).toEqual(["2", "1"]);
    expect(state.activeId).toBe("2");
  });

  it("caps history at 20 entries", () => {
    for (let i = 0; i < 25; i++) {
      useVerixStore.getState().pushEntry(makeEntry(String(i)));
    }
    expect(useVerixStore.getState().history).toHaveLength(20);
  });

  it("clear() empties history and active id", () => {
    useVerixStore.getState().pushEntry(makeEntry("1"));
    useVerixStore.getState().clear();

    const state = useVerixStore.getState();
    expect(state.history).toEqual([]);
    expect(state.activeId).toBeNull();
  });
});
