import { lookupDrugLabel } from "@/lib/openfda";

function mockFetchOnce(body: unknown, ok = true) {
  global.fetch = jest.fn().mockResolvedValue({
    ok,
    json: async () => body,
  }) as jest.Mock;
}

describe("lookupDrugLabel", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns parsed sections when openFDA finds a brand-name match", async () => {
    mockFetchOnce({
      results: [
        {
          openfda: { brand_name: ["Lipitor"], generic_name: ["atorvastatin"] },
          indications_and_usage: ["Lipitor is indicated to reduce LDL-C."],
          dosage_and_administration: ["Starting dose is 10 or 20 mg once daily."],
        },
      ],
    });

    const result = await lookupDrugLabel("Lipitor");

    expect(result.found).toBe(true);
    expect(result.brandName).toBe("Lipitor");
    expect(result.sections).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ section: "indications_and_usage" }),
        expect.objectContaining({ section: "dosage_and_administration" }),
      ])
    );
  });

  it("truncates long section text instead of returning it verbatim", async () => {
    const longText = "A".repeat(2000);
    mockFetchOnce({
      results: [{ openfda: {}, warnings: [longText] }],
    });

    const result = await lookupDrugLabel("Something");

    expect(result.sections[0].text.length).toBeLessThan(longText.length);
  });

  it("returns found:false when every lookup attempt comes back empty", async () => {
    mockFetchOnce({ results: [] });

    const result = await lookupDrugLabel("NotARealDrugXYZ");

    expect(result.found).toBe(false);
    expect(result.sections).toEqual([]);
  });

  it("returns found:false for a blank query without calling the network", async () => {
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy as unknown as typeof fetch;

    const result = await lookupDrugLabel("   ");

    expect(result.found).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
