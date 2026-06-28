import { apiFetch } from "./backend";

export async function createPendingAgentAction(input: {
  actionType: "cart_add_item";
  productId?: string;
  productSlug?: string;
  quantity?: number;
  source?: "chat" | "product_card" | "quick_action" | "agent_tool";
}) {
  return apiFetch<{ success: boolean; pendingAction: any }>("/api/agent-actions/pending", {
    method: "POST",
    json: input,
  });
}

export async function approveAgentAction(actionId: string) {
  return apiFetch<{
    success: boolean;
    status: string;
    message: string;
    productName: string;
    quantity: number;
    cart: any;
  }>(`/api/agent-actions/${encodeURIComponent(actionId)}/approve`, {
    method: "POST",
  });
}

export async function declineAgentAction(actionId: string) {
  return apiFetch<{
    success: boolean;
    status: string;
    message: string;
  }>(`/api/agent-actions/${encodeURIComponent(actionId)}/decline`, {
    method: "POST",
  });
}

export async function getAgentAction(actionId: string) {
  return apiFetch<{ success: boolean; pendingAction: any }>(`/api/agent-actions/${encodeURIComponent(actionId)}`);
}
