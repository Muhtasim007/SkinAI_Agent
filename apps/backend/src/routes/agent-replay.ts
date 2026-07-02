import { Hono } from "hono";
import { AgentActionTrace } from "../models/agent-action-trace";
import { replayAgentTrace } from "../services/agents/trace-replay";

export const agentReplayRoutes = new Hono();

agentReplayRoutes.get("/agent-replay/:traceId", async (c) => {
  const traceId = c.req.param("traceId");
  const trace = await AgentActionTrace.findById(traceId).lean();
  
  if (!trace) {
    return c.json({ ok: false, error: "trace_not_found" }, 404);
  }

  const simulatedTools = trace.tools || [];
  const simulatedIntent = trace.intent;

  const result = await replayAgentTrace(traceId, simulatedIntent, simulatedTools);

  return c.json({
    ok: true,
    traceId,
    originalIntent: trace.intent,
    originalTools: trace.tools,
    replay: result,
  });
});
