import type { AnalysisViewRequest } from "./analysisViewRequest.js";

export const canProjectArtifactInventoryViewInline = (
  operation: string,
  view: AnalysisViewRequest,
): boolean =>
  (operation === "inspect_artifact" || operation === "inventory_artifact") &&
  (view.kind === "summary" ||
    (view.kind === "inventory" && view.collection !== "format_record_headers"));
