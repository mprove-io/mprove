export type GetParameterLabelOutput = {
  source?: string;
  field: string;
};

export function getParameterLabel(item: {
  label: string;
  suggestModelDimension?: string;
  storeModel?: string;
}): GetParameterLabelOutput {
  let { label, suggestModelDimension, storeModel } = item;

  let sourceId: string = suggestModelDimension?.split('.').at(-2) ?? storeModel;

  let source: string = sourceId?.split('_').join(' ');

  let normalizedLabel: string = label.split('_').join(' ');

  let field: string =
    source &&
    normalizedLabel.toLowerCase().startsWith(`${source.toLowerCase()} `)
      ? normalizedLabel.slice(source.length + 1)
      : label;

  let parameterLabel: GetParameterLabelOutput = {
    source: source,
    field: field
  };

  return parameterLabel;
}
