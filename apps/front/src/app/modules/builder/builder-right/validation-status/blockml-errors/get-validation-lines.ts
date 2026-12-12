import { isDefined } from '#common/functions/is-defined/is-defined';
import type { BmlError } from '#common/types/blockml/diagnostics/bml-error';
import type { BmlErrorLine } from '#common/types/blockml/diagnostics/bml-error-line';
import type { ErTitle } from '#common/types/blockml/diagnostics/er-title';

export function getValidationLines(item: { error: BmlError }): BmlErrorLine[] {
  let { error } = item;

  let { lines, message, title } = error;

  // Previously saved compilations have only Malloy's formatted log.
  if (
    title !== ('FAILED_TO_COMPILE_MALLOY' satisfies ErTitle) ||
    lines.some(line => isDefined(line.message)) ||
    !message.startsWith('Error: Error(s) compiling model:\n')
  ) {
    return lines;
  }

  let entries: string[] = message
    .split('\n')
    .slice(1)
    .filter(text => !text.startsWith('FILE: ') && !text.startsWith('  |'));

  let parsedLines: BmlErrorLine[] = [];

  // Keep the entire log if any message cannot be paired unambiguously.
  if (entries.length !== lines.length) {
    return lines;
  }

  for (let i = 0; i < entries.length; i++) {
    let match: RegExpMatchArray = entries[i].match(
      /^line (\d+): (?:char \d+: )?(.+)$/
    );

    if (!match || Number(match[1]) !== lines[i].lineNumber) {
      return lines;
    }

    parsedLines.push({ ...lines[i], message: match[2] });
  }

  return parsedLines;
}
