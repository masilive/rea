import type { ToolAvailabilityDeclaration } from "../contracts/toolAvailability.js";
import { TOOL_CONTRACTS } from "../contracts/toolContracts.js";
import {
  admitTool,
  type SessionLane,
  type SessionRefusal,
} from "../application/binary/sessionAdmission.js";

const DECLARED_AVAILABILITY: ReadonlyMap<
  string,
  ToolAvailabilityDeclaration | undefined
> = new Map(
  TOOL_CONTRACTS.map((contract) => [
    contract.name,
    "availability" in contract ? contract.availability : undefined,
  ]),
);

export const admitDeclaredTool = (
  tool: string,
  lane: SessionLane,
): SessionRefusal | undefined =>
  admitTool(tool, DECLARED_AVAILABILITY.get(tool), lane);
