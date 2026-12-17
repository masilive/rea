import { describe, expect, it } from "vitest";

import { ARTIFACT_COMPARISON_EXAMPLE } from "../../contracts/artifactComparisonExample.js";
import { immutableEvidence, type Evidence } from "../../domain/evidence.js";
import type { AnalysisViewRequest } from "../../domain/analysisView/analysisViewRequest.js";
import { analysisViewResultSchema } from "../../domain/analysisView/analysisViewResult.js";
import {
  inspectAnalysisViewValidated,
  summarizeOverBudgetEvidence,
} from "./AnalysisViewService.js";
import {
  inspectArtifactInventoryAnalysisViewValidated,
  summarizeArtifactInventoryOverBudgetEvidence,
} from "./ArtifactInventoryAnalysisView.js";

const inventoryEvidence = (): Evidence =>
  structuredClone(ARTIFACT_COMPARISON_EXAMPLE.left) as Evidence;

const input = (evidence: Evidence, view: AnalysisViewRequest) => ({
  source: { kind: "inline" as const, evidence },
  view,
});

describe("artifact inventory analysis-view projection", () => {
  it.each([
    { kind: "summary" },
    {
      kind: "inventory",
      collection: "occurrences",
      offset: 0,
      limit: 2,
    },
  ] as const)("matches the universal projector for $kind", (view) => {
    const evidence = inventoryEvidence();
    const expected = inspectAnalysisViewValidated(input(evidence, view));
    const actual = inspectArtifactInventoryAnalysisViewValidated(
      input(evidence, view),
    );
    expect(actual).toEqual(expected);
    expect(actual.ok).toBe(true);
    if (actual.ok)
      expect(
        analysisViewResultSchema.safeParse(actual.value.normalized_result)
          .success,
      ).toBe(true);
  });

  it("matches the universal projector for immutable source Evidence", () => {
    const evidence = immutableEvidence(inventoryEvidence());
    const view = { kind: "summary" } as const;
    const expected = inspectAnalysisViewValidated(input(evidence, view));
    const actual = inspectArtifactInventoryAnalysisViewValidated(
      input(evidence, view),
    );
    expect(actual).toEqual(expected);
    expect(actual.ok).toBe(true);
  });

  it("matches the universal over-budget summary", () => {
    const evidence = immutableEvidence(inventoryEvidence());
    expect(summarizeArtifactInventoryOverBudgetEvidence(evidence)).toEqual(
      summarizeOverBudgetEvidence(evidence),
    );
  });
});
