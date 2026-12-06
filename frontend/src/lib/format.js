export function formatPrice(value) {
  const n = Number(value || 0);
  return Math.round(n).toLocaleString('es');
}

export function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('es-BO');
}
