import { type Range, StateField, type Text } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  WidgetType
} from '@codemirror/view';

export type Conflict = {
  from: number;
  current: number;
  separator: number;
  incoming: number;
  end: number;
  to: number;
};

type MergeConflictsOutput = {
  conflicts: Conflict[];
  decorationSet: DecorationSet;
};

class ConflictActions extends WidgetType {
  constructor(private conflict: Conflict) {
    super();
  }

  override toDOM(view: EditorView): HTMLElement {
    let bar: HTMLDivElement = document.createElement('div');

    bar.className = 'merge-actions';

    [
      { label: 'Accept current', isLeft: true, isRight: false },
      { label: 'Accept incoming', isLeft: false, isRight: true },
      { label: 'Accept both', isLeft: true, isRight: true }
    ].forEach(({ label, isLeft, isRight }) => {
      let button: HTMLButtonElement = document.createElement('button');

      button.type = 'button';
      button.className = 'panel-outline-action panel-outline-action-compact';
      button.textContent = label;
      button.onclick = () => {
        if (
          view.state.readOnly ||
          !view.state.facet(EditorView.editable) ||
          view.state
            .field(mergeConflictField)
            .conflicts.indexOf(this.conflict) < 0
        ) {
          return;
        }

        let { from, current, separator, incoming, end, to } = this.conflict;

        let left: string = view.state.sliceDoc(current, separator);

        let right: string = view.state.sliceDoc(incoming, end);

        let replacement: string = (isLeft ? left : '') + (isRight ? right : '');

        view.dispatch({
          changes: { from: from, to: to, insert: replacement },
          selection: { anchor: from },
          userEvent: 'input.merge'
        });
        view.focus();
      };

      bar.append(button);
    });

    return bar;
  }
}

function mergeConflicts(item: { doc: Text }): MergeConflictsOutput {
  let { doc } = item;

  let conflicts: Conflict[] = [];

  let decorations: Range<Decoration>[] = [];

  let from = -1;

  let separator = -1;

  // Restart at each opening marker so a partially edited block cannot
  // consume the next conflict.
  let cursor: ReturnType<Text['iterLines']> = doc.iterLines();

  for (let i = 1; i <= doc.lines; i++) {
    let text: string = cursor.next().value;

    if (/^<{7,}(?: |$)/.test(text)) {
      from = i;
      separator = -1;
    } else if (from > 0 && /^={7,}$/.test(text)) {
      if (separator > 0) {
        from = -1;
      }

      separator = i;
    } else if (from > 0 && /^>{7,}(?: |$)/.test(text)) {
      if (separator > 0) {
        let conflict: Conflict = {
          from: doc.line(from).from,
          current: doc.line(from).to + 1,
          separator: doc.line(separator).from,
          incoming: doc.line(separator).to + 1,
          end: doc.line(i).from,
          to: Math.min(doc.length, doc.line(i).to + 1)
        };

        conflicts.push(conflict);
        decorations.push(
          Decoration.widget({
            widget: new ConflictActions(conflict),
            block: true,
            side: -1
          }).range(conflict.from)
        );

        for (let j = from; j <= i; j++) {
          decorations.push(
            Decoration.line({
              class: j < separator ? 'merge-current' : 'merge-incoming'
            }).range(doc.line(j).from)
          );
        }
      }

      from = -1;
    }
  }

  let output: MergeConflictsOutput = {
    conflicts: conflicts,
    decorationSet: Decoration.set(decorations, true)
  };

  return output;
}

export const mergeConflictField = StateField.define<MergeConflictsOutput>({
  create: state => mergeConflicts({ doc: state.doc }),
  update: (value, tr) =>
    tr.docChanged ? mergeConflicts({ doc: tr.newDoc }) : value,
  provide: field =>
    EditorView.decorations.from(field, value => value.decorationSet)
});
