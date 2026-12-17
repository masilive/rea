import { unknownTarget } from "../../domain/targetIdentity.js";
import { isNativeObservationOperation } from "../../domain/native/nativeOperations.js";
import { INSPECT_ANALYSIS_VIEW_OPERATION } from "../../domain/analysisView/analysisViewErrors.js";
import { ANALYSIS_VIEW_PROVIDER } from "../../domain/investigationProviders.js";
import type { EvidenceLookup } from "../EvidenceInputResolver.js";
import {
  resolveEvidenceInput,
  resolveSummaryParent,
} from "../EvidenceInputResolver.js";
import { isRetainedViewOperation } from "../../domain/analysisView/retainedViewOperations.js";
import type { AnalysisError } from "../../domain/analysisErrorBase.js";
import { analysisInputErrorFromIssues } from "../../domain/inputIssueProjection.js";
import { validateAnalysisViewSubject } from "../../domain/analysisView/analysisViewParent.js";
import {
  safeParseEvidence,
  unsupportedEvidenceFormatError,
} from "../../domain/evidenceValidation.js";
import { isUnsupportedEvidenceFormat } from "../../domain/evidenceFormat.js";
import {
  createEvidence,
  evidenceLocalTarget,
  evidenceSubjectDisplay,
  evidenceSubjectInput,
  rebindEvidenceToTargetPath,
  type Evidence,
  type EvidenceSubjectTarget,
} from "../../domain/evidence.js";
import type {
  AnalysisViewRequest,
  InspectAnalysisViewInput,
} from "../../domain/analysisView/analysisViewRequest.js";
import type { AnalysisViewParent } from "../../domain/analysisView/analysisViewParent.js";
import type { AnalysisViewResult } from "../../domain/analysisView/analysisViewResult.js";
import {
  immutableJsonSnapshotMember,
  isImmutableJsonSnapshot,
} from "../../domain/immutableJson.js";
import { err, ok, type Result } from "../../domain/result.js";
import { jsonValueByteLength } from "../../domain/jsonValueByteLength.js";
import { jsonStringByteLength } from "../../domain/jsonStringByteLength.js";
import { currentAgentResultBudget } from "../../domain/agentResultBudget.js";
import { DEFAULT_AGENT_RESULT_BUDGET_BYTES } from "../../domain/analysisResourceLimits.js";

export interface ReadyAnalysisViewInput {
  readonly source: Exclude<
    InspectAnalysisViewInput["source"],
    { kind: "evidence-file" }
  >;
  readonly view: AnalysisViewRequest;
}

export interface AnalysisViewProjection {
  readonly admitInlineEvidence: (value: unknown) => Result<void, AnalysisError>;
  readonly project: (
    parent: AnalysisViewParent,
    evidenceJsonPageBytes: number,
  ) => Result<AnalysisViewResult, AnalysisError>;
}

export type AnalysisViewProjectionFactory = (
  view: AnalysisViewRequest,
) => AnalysisViewProjection;

export const viewBudgetBytes = (agentBudgetSeed: string | undefined): number =>
  currentAgentResultBudget(agentBudgetSeed)?.bytes ??
  DEFAULT_AGENT_RESULT_BUDGET_BYTES;

export const projectReadyAnalysisView = (
  input: ReadyAnalysisViewInput,
  lookup: EvidenceLookup | undefined,
  budgetBytes: number,
  prepareProjection: AnalysisViewProjectionFactory,
): Result<Evidence, AnalysisError> => {
  const projection = prepareProjection(input.view);
  const resolved = resolveAnalysisViewSource(input, lookup, projection);
  if (!resolved.ok) return resolved;
  return projectResolvedAnalysisView({
    input,
    projection,
    parent: resolved.value,
    budgetBytes,
  });
};

export interface ResolvedAnalysisViewProjectionInput {
  readonly input: ReadyAnalysisViewInput;
  readonly projection: AnalysisViewProjection;
  readonly parent: Evidence;
  readonly budgetBytes: number;
  readonly selectedTarget?: EvidenceSubjectTarget | undefined;
  readonly formatRecordPage?: AnalysisViewParent["formatRecordPage"];
}

export const projectResolvedAnalysisView = ({
  input,
  projection,
  parent,
  budgetBytes,
  selectedTarget,
  formatRecordPage,
}: ResolvedAnalysisViewProjectionInput): Result<Evidence, AnalysisError> => {
  const presentation =
    selectedTarget === undefined
      ? parent
      : rebindEvidenceToTargetPath(parent, selectedTarget);
  const viewParent = {
    ...analysisViewParentOf(parent, presentation),
    ...(formatRecordPage === undefined ? {} : { formatRecordPage }),
  };
  const project = (pageBytes: number): Result<Evidence, AnalysisError> => {
    const projected = projection.project(viewParent, pageBytes);
    if (!projected.ok) return projected;
    const identity = validateAnalysisViewSubject(
      parent.subject,
      projected.value.artifact?.sha256,
    );
    if (!identity.ok) return identity;
    return ok(createAnalysisViewEvidence(input, presentation, projected.value));
  };
  return input.view.kind === "evidence-json" && input.view.limit === undefined
    ? evidenceJsonPageWithin(budgetBytes, project)
    : project(budgetBytes);
};

const evidenceJsonPageWithin = (
  budgetBytes: number,
  project: (pageBytes: number) => Result<Evidence, AnalysisError>,
): Result<Evidence, AnalysisError> => {
  let pageBytes = budgetBytes;
  for (;;) {
    const page = project(pageBytes);
    if (!page.ok) return page;
    const excess = jsonValueByteLength(page.value) - budgetBytes;
    if (excess <= 0 || pageBytes === 1) return page;
    const { text } = page.value.normalized_result as { readonly text: string };
    const textBytes = jsonStringByteLength(text) - 2;
    pageBytes = Math.max(1, Math.min(pageBytes - 1, textBytes - excess));
  }
};

export const analysisViewParentOf = (
  parent: Evidence,
  presentation: Evidence = parent,
): AnalysisViewParent => ({
  evidenceId: parent.evidence_id,
  operation: parent.operation,
  predicateType: parent.predicate_type,
  provider: parent.provider,
  analysisProfile: parent.analysis_profile,
  authority: parent.authority,
  environment: parent.environment,
  rawResult: parent.raw_result,
  normalizedResult:
    immutableJsonSnapshotMember(parent, "normalized_result") ??
    parent.normalized_result,
  sealedResult: isImmutableJsonSnapshot(parent),
  subject: presentation.subject,
  limitations: parent.limitations,
  parameters: parent.parameters,
  artifact: viewArtifact(presentation),
  evidence: parent,
});

export const resolveAnalysisViewSource = (
  { source, view }: ReadyAnalysisViewInput,
  lookup: EvidenceLookup | undefined,
  projection: Pick<AnalysisViewProjection, "admitInlineEvidence">,
): Result<Evidence, AnalysisError> => {
  const selected = selectAnalysisViewSource(source, lookup, projection);
  if (!selected.ok || view.kind === "evidence-json") return selected;
  const parent = resolveSummaryParent(
    selected.value,
    isRetainedViewOperation,
    lookup,
  );
  if (!parent.ok) parent.error.retainDiagnostics({ input_path: ["source"] });
  return parent;
};

const selectAnalysisViewSource = (
  source: ReadyAnalysisViewInput["source"],
  lookup: EvidenceLookup | undefined,
  projection: Pick<AnalysisViewProjection, "admitInlineEvidence">,
): Result<Evidence, AnalysisError> => {
  if (source.kind === "retained-evidence")
    return resolveEvidenceInput(source, lookup);
  const admitted = projection.admitInlineEvidence(source.evidence);
  if (!admitted.ok) return admitted;
  return authenticateEvidence(source.evidence, ["source", "evidence"], {
    source,
  });
};

const authenticateEvidence = (
  value: unknown,
  path: readonly (string | number)[],
  input: unknown,
): Result<Evidence, AnalysisError> => {
  const parsed = safeParseEvidence(value);
  if (parsed.ok) return parsed;
  const cause = parsed.error;
  if (isUnsupportedEvidenceFormat(cause))
    return err(unsupportedEvidenceFormatError(cause));
  return err(
    analysisInputErrorFromIssues(
      INSPECT_ANALYSIS_VIEW_OPERATION,
      cause.issues.map((issue) => ({
        ...issue,
        path: [...path, ...issue.path],
      })),
      input,
      { cause },
    ),
  );
};

const createAnalysisViewEvidence = (
  input: ReadyAnalysisViewInput,
  parent: Evidence,
  result: AnalysisViewResult,
): Evidence => {
  const subject =
    parent.subject.identity.kind === "unknown"
      ? unknownTarget("derived-from-linked-evidence")
      : evidenceSubjectInput(parent.subject);
  const nativeFunctionView = nativeFunctionAnalysisView(result);
  const nativeObservationView = isNativeObservationAnalysisView(result);
  return createEvidence(
    subject,
    ANALYSIS_VIEW_PROVIDER,
    {
      predicateType: "rea.analysis-view",
      operation: INSPECT_ANALYSIS_VIEW_OPERATION,
      parameters: {
        parent_evidence_id: parent.evidence_id,
        view: input.view,
      },
      result,
      rawResult: null,
      confidence: analysisViewConfidence(parent, result),
      authority: parent.authority,
      environment: parent.environment,
      limitations: result.limitations,
      ...((nativeFunctionView !== undefined || nativeObservationView) &&
      parent.relationship_coverage !== null
        ? { relationshipCoverage: parent.relationship_coverage }
        : {}),
      locations: [
        ...(result.artifact != null && result.artifact.path.length > 0
          ? [{ kind: "artifact-path" as const, path: result.artifact.path }]
          : []),
        ...(parent.operation === "procedure_pseudo_code"
          ? parent.locations.filter(
              (location) =>
                location.kind !== "artifact-path" ||
                location.path !== result.artifact?.path,
            )
          : []),
        ...(nativeFunctionView !== undefined &&
        nativeFunctionView.procedure_address !== null &&
        nativeFunctionView.procedure_address.length > 0
          ? [
              {
                kind: "address" as const,
                address: nativeFunctionView.procedure_address,
              },
            ]
          : []),
      ],
      evidenceLinks: [parent.evidence_id],
    },
    { immutable: true },
  );
};

const nativeFunctionAnalysisView = (result: AnalysisViewResult) =>
  result.kind === "native" ||
  (result.kind === "summary" && result.parent_operation === "analyze_function")
    ? result
    : undefined;

const isNativeObservationAnalysisView = (result: AnalysisViewResult): boolean =>
  result.kind === "native-observation" ||
  result.kind === "native-context" ||
  result.kind === "native-instruction-references" ||
  (result.kind === "summary" &&
    isNativeObservationOperation(result.parent_operation));

const analysisViewConfidence = (
  parent: Evidence,
  result: AnalysisViewResult,
): "inferred" | "derived" =>
  parent.confidence === "inferred" ||
  result.kind === "environment-state" ||
  result.kind === "environment-coverage" ||
  ((result.kind === "api-surface" || result.kind === "environment-manifest") &&
    result.templated_groups > 0)
    ? "inferred"
    : "derived";

const viewArtifact = (
  evidence: Evidence,
): { readonly path: string; readonly sha256: string } | null => {
  const target = evidenceLocalTarget(evidence);
  const display = evidenceSubjectDisplay(evidence);
  return target === undefined || display === undefined
    ? null
    : { path: display.local_path, sha256: target.sha256 };
};
