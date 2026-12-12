/** Keep the same three staggered rows on phones; outer items are reached by panning. */
export function mobileLayout(items: { id: string; x: number; y: number; width: number; height: number }[]) {
  const rowFor = (y: number) => y < 0 ? 0 : y > 0 ? 2 : 1;
  const heights = [0, 0, 0];
  for (const item of items) {
    const row = rowFor(item.y);
    heights[row] = Math.max(heights[row], item.height / item.width);
  }
  return new Map(items.map(item => {
    const row = rowFor(item.y);
    return [item.id, { row, style: {
      '--mobile-column': item.x / 350,
      '--mobile-half-row': heights[row] / 2,
    } }];
  }));
}
