import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ErTitle } from '#common/types/blockml/diagnostics/er-title';
import type {
  BmlErrorsNode,
  ErrorDescription,
  ErrorReporter
} from './blockml-errors.component';

export function groupMalloyErrors(item: { file: BmlErrorsNode }): void {
  let { file } = item;

  let title: ErTitle = 'FAILED_TO_COMPILE_MALLOY';

  let models: BmlErrorsNode[] = file.children.filter(
    child => child.title === title
  );

  if (models.length === 0 || models[0].descriptions[0].lines.length === 0) {
    return;
  }

  let descriptionByMessage: Map<string, ErrorDescription> = new Map();

  // Imported files are labeled "source.malloy <-- model.malloy" by BlockML.
  let reporters: ErrorReporter[] = models.map(model => {
    let [sourceName, modelName] =
      model.descriptions[0].lines[0].fileName.split(' <-- ');

    return { name: modelName ?? sourceName, message: model.message };
  });

  models.forEach(model => {
    model.descriptions.forEach(({ message, lines }) => {
      let description: ErrorDescription = descriptionByMessage.get(message);

      if (isUndefined(description)) {
        description = { message: message, lines: [] };

        descriptionByMessage.set(message, description);
      }

      lines.forEach(line => {
        if (
          description.lines.findIndex(
            entry => entry.lineNumber === line.lineNumber
          ) < 0
        ) {
          description.lines.push(line);
        }
      });
    });
  });

  file.name = file.name.split(' <-- ')[0];

  let group: BmlErrorsNode = {
    id: models[0].id,
    title: title,
    name: null,
    isError: true,
    children: [],
    reporters: reporters,
    descriptions: Array.from(descriptionByMessage.values())
  };

  file.children = file.children
    .filter(child => child === models[0] || child.title !== title)
    .map(child => (child === models[0] ? group : child));
}
