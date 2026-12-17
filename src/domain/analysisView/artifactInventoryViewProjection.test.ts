import { describe, expect, it } from "vitest";

import type { AnalysisViewParent } from "./analysisViewParent.js";
import { prepareArtifactInventoryAnalysisViewProjection } from "./artifactInventoryViewProjection.js";

const parent = (
  overrides: Partial<AnalysisViewParent> = {},
): AnalysisViewParent => ({
  predicateType: "rea.analysis",
  evidenceId: `ev_${"b".repeat(64)}`,
  operation: "inventory_artifact",
  normalizedResult: {},
  limitations: [],
  ...overrides,
});

describe("artifact inventory analysis-view projection admission", () => {
  it("rejects malformed parent Evidence identifiers before projection", () => {
    const projection = prepareArtifactInventoryAnalysisViewProjection({
      kind: "summary",
    });
    for (const evidenceId of [`xx_${"a".repeat(64)}`, "ev_bad"]) {
      const projected = projection.project(parent({ evidenceId }), 1024);
      expect(projected).toMatchObject({
        ok: false,
        error: {
          _tag: "AnalysisInputError",
          issues: [
            {
              path: ["source"],
              reason: "invalid_format",
              message: "Parent Evidence ID is not a digest-backed identifier.",
            },
          ],
        },
      });
    }
  });

  it("passes through the inventory-source rejection for non-artifact operations", () => {
    const projection = prepareArtifactInventoryAnalysisViewProjection({
      kind: "summary",
    });
    expect(
      projection.project(
        parent({ operation: "analyze_javascript_application" }),
        1024,
      ),
    ).toMatchObject({
      ok: false,
      error: {
        _tag: "AnalysisInputError",
        issues: [
          {
            path: ["source"],
            reason: "invalid_value",
            message:
              "Inventory views require inventory_artifact or inspect_artifact Evidence.",
          },
        ],
      },
    });
  });
});
