import type { AnalysisError } from "../../domain/analysisErrorBase.js";
import { evidenceSubjectTarget, type Evidence } from "../../domain/evidence.js";
import type { Result } from "../../domain/result.js";
import { prepareArtifactInventoryAnalysisViewProjection } from "../../domain/analysisView/artifactInventoryViewProjection.js";
import type { EvidenceLookup } from "../EvidenceInputResolver.js";
import {
  projectReadyAnalysisView,
  projectResolvedAnalysisView,
  viewBudgetBytes,
  type ReadyAnalysisViewInput,
} from "./AnalysisViewProjection.js";

export const inspectArtifactInventoryAnalysisViewValidated = (
  input: ReadyAnalysisViewInput,
  lookup?: EvidenceLookup,
  agentBudgetSeed?: string,
): Result<Evidence, AnalysisError> =>
  projectReadyAnalysisView(
    input,
    lookup,
    viewBudgetBytes(agentBudgetSeed),
    prepareArtifactInventoryAnalysisViewProjection,
  );

export const summarizeArtifactInventoryOverBudgetEvidence = (
  evidence: Evidence,
): Result<Evidence, AnalysisError> => {
  const view = { kind: "summary" } as const;
  const source = {
    kind: "retained-evidence" as const,
    evidence_id: evidence.evidence_id,
  };
  return projectResolvedAnalysisView({
    input: { source, view },
    projection: prepareArtifactInventoryAnalysisViewProjection(view),
    parent: evidence,
    budgetBytes: viewBudgetBytes(undefined),
    selectedTarget: evidenceSubjectTarget(evidence.subject),
  });
};
