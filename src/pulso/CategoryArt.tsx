export function CategoryArt({ category }: { category: string }) {
  return <img src={art(category)} alt="" draggable={false} />;
}

const models = new Set(['tv', 'phone', 'refrigerator', 'washing_machine', 'dryer', 'blender',
  'small_appliance', 'air_conditioner', 'stove', 'freezer', 'dishwasher', 'microwave']);
const art = (category: string) => '/assets/pulso/categories/' + (models.has(category) ? category : 'other') + '.webp';
