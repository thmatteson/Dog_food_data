export default function IngredientsList({
  ingredients,
}: {
  ingredients: string;
}) {
  if (!ingredients)
    return <p className="text-sm text-slate-500">No ingredient data available.</p>;
  return <p className="text-sm leading-relaxed text-slate-700">{ingredients}</p>;
}
