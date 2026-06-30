import type { LocalVisualPipelineResult } from "../../types/visual-pipeline";
import type { evaluateSelectiveDeferral } from "../routing/uncertainty-evaluator";

export type ConsensusCouncilInput = {
  userText: string;
  visualResult: LocalVisualPipelineResult;
  selectiveDeferral: ReturnType<typeof evaluateSelectiveDeferral>;
  selectedProducts?: Array<Record<string, any>>;
  evidencePacket?: Record<string, any>;
  patientView?: boolean;
  userId?: string;
  conversationId?: string;
};
