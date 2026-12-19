import { DiffEditor } from '@acrodata/code-editor';
import { type AfterViewInit, Directive, type OnDestroy } from '@angular/core';
import type { EditorView } from '@codemirror/view';

@Directive({
  selector: 'diff-editor',
  standalone: false
})
export class DiffScrollDirective implements AfterViewInit, OnDestroy {
  private syncScrollCleanups: (() => void)[] = [];

  constructor(private diffEditor: DiffEditor) {}

  ngAfterViewInit() {
    let { a: editorA, b: editorB } = this.diffEditor.mergeView;

    let mirroredPosition: Map<EditorView, number> = new Map();

    let syncScrollHandler = (source: EditorView, target: EditorView) => {
      return () => {
        let position: number = source.scrollDOM.scrollTop;

        let mirrored: number = mirroredPosition.get(source);

        mirroredPosition.delete(source);

        // A mirrored event can arrive after the next user scroll.
        if (position === mirrored || target.scrollDOM.scrollTop === position) {
          return;
        }

        target.scrollDOM.scrollTop = position;

        mirroredPosition.set(target, target.scrollDOM.scrollTop);
      };
    };

    let aToB: () => void = syncScrollHandler(editorA, editorB);

    let bToA: () => void = syncScrollHandler(editorB, editorA);

    editorA.scrollDOM.addEventListener('scroll', aToB);
    editorB.scrollDOM.addEventListener('scroll', bToA);

    this.syncScrollCleanups.push(
      () => editorA.scrollDOM.removeEventListener('scroll', aToB),
      () => editorB.scrollDOM.removeEventListener('scroll', bToA)
    );

    aToB();
  }

  ngOnDestroy() {
    this.syncScrollCleanups.forEach(cleanup => cleanup());
  }
}
