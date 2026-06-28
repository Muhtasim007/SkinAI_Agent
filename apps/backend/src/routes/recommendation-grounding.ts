import { Hono } from "hono";
import {
  latestRecommendationGrounding,
  serializeRecommendationGrounding,
} from "../services/recommendation-grounding";

export const recommendationGroundingRoutes = new Hono();

recommendationGroundingRoutes.get("/recommendation-grounding/latest", async (c) => {
  const { userId } = c.get("auth");
  const grounding = await latestRecommendationGrounding(userId);
  return c.json({ grounding: serializeRecommendationGrounding(grounding) });
});
