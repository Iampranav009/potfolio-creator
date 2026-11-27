export function clicksPer100Views(clicks: number, views: number) {
  return views > 0 ? (clicks * 100 / views).toFixed(1) : null;
}
