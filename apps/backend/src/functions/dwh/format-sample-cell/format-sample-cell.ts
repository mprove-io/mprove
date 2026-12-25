export function formatSampleCell(item: { value: unknown }): string {
  let { value } = item;

  let text: string;

  if (value === null) {
    text = 'NULL';
  } else if (
    typeof value === 'object' &&
    (Array.isArray(value) ||
      typeof value.toString !== 'function' ||
      value.toString === Object.prototype.toString)
  ) {
    text = JSON.stringify(value, (_key, nestedValue) =>
      typeof nestedValue === 'bigint' ? String(nestedValue) : nestedValue
    );
  } else {
    text = String(value);
  }

  return text;
}
