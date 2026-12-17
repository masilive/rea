export const ARTIFACT_PROVIDER_TOOL_NAMES = [
  "inspect_artifact",
  "extract_artifact",
  "decode_interface_builder",
  "inspect_keyed_archive",
  "inspect_asset_catalog",
  "trace_dylib_resolution",
] as const;

export const ARTIFACT_ANALYSIS_OPERATIONS = [
  "inventory_artifact",
  ...ARTIFACT_PROVIDER_TOOL_NAMES,
] as const;

export type ArtifactAnalysisOperation =
  (typeof ARTIFACT_ANALYSIS_OPERATIONS)[number];
