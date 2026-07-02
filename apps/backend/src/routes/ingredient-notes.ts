import { Hono } from "hono";
import { getIngredientNote, getAllCommonIngredients } from "../services/ingredients/ingredient-notes-service";
import { Product } from "../models/product";

export const ingredientNotesRoutes = new Hono();

// GET /api/ingredient-notes
ingredientNotesRoutes.get("/ingredient-notes", async (c) => {
  try {
    const q = c.req.query("q");
    if (q && q.trim()) {
      const note = getIngredientNote(q);
      if (!note) {
        return c.json({
          ingredient: q.trim(),
          category: "unknown",
          summary: "No curated notes are available for this ingredient in our database.",
          suitability: {
            acneProne: "unknown",
            sensitiveSkin: "unknown"
          },
          cautions: [],
          evidenceLevel: "not_configured",
          citations: []
        });
      }
      return c.json(note);
    }

    const allNotes = getAllCommonIngredients();
    return c.json(allNotes);
  } catch (err: any) {
    console.error("[ingredient-notes-route] failed:", err);
    return c.json({ error: "Internal server error" }, 500);
  }
});

// GET /api/ingredient-notes/product/:productId
ingredientNotesRoutes.get("/ingredient-notes/product/:productId", async (c) => {
  try {
    const productId = c.req.param("productId");
    const product = await Product.findById(productId).lean();
    if (!product) {
      return c.json({ error: "Product not found" }, 404);
    }

    const ingredientList = product.ingredients || [];
    if (ingredientList.length === 0) {
      return c.json([]);
    }

    const notes = ingredientList
      .map((ingName: string) => getIngredientNote(ingName))
      .filter(Boolean);

    return c.json(notes);
  } catch (err: any) {
    console.error("[ingredient-notes-product-route] failed:", err);
    return c.json({ error: "Internal server error" }, 500);
  }
});
