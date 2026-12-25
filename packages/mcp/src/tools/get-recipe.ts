import { z } from 'zod';
import { PLY_RECIPES, findRecipe } from '../recipes';
import { failJson, okJson } from '../result';

export const getRecipeInput = {
  recipe: z
    .string()
    .optional()
    .describe(
      `Blueprint slug (${PLY_RECIPES.map((r) => r.slug).join(', ')}) or omit / pass 'list' to list all available multi-component blueprints.`
    ),
};

export async function getRecipe(args: { recipe?: string } = {}) {
  const raw = args.recipe?.trim();
  if (!raw || raw.toLowerCase() === 'list' || raw.toLowerCase() === 'all') {
    return okJson({
      ok: true,
      recipes: PLY_RECIPES.map((r) => ({
        slug: r.slug,
        title: r.title,
        tier: r.tier,
        summary: r.summary,
        components: r.components,
        installCommand: r.installCommand,
      })),
    });
  }

  const found = findRecipe(raw);
  if (!found) {
    return failJson(`Unknown recipe: '${raw}'.`, {
      availableRecipes: PLY_RECIPES.map((r) => r.slug),
    });
  }

  return okJson({
    ok: true,
    ...found,
  });
}
