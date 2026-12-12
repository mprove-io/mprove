import { BmError } from '#blockml/classes/bm-error/bm-error';
import type { BmlError } from '#common/types/blockml/diagnostics/bml-error';
import type { BmlErrorLine } from '#common/types/blockml/diagnostics/bml-error-line';
export function wrapErrors(item: { errors: BmError[] }) {
  let { errors } = item;

  let bmlErrors: BmlError[] = errors.map(x => {
    let bmlError: BmlError = {
      title: x.title.toString(),
      message: x.message,
      lines: x.lines.map(eLine => {
        let line: BmlErrorLine = {
          message: eLine.message,
          lineNumber: eLine.line,
          fileName: eLine.name,
          fileId: eLine.path
        };
        return line;
      })
    };
    return bmlError;
  });

  return bmlErrors;
}
