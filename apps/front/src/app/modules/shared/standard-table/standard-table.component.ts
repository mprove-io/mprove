import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  contentChild,
  type ElementRef,
  input,
  signal,
  TemplateRef,
  viewChild
} from '@angular/core';
import { NgScrollbarModule } from 'ngx-scrollbar';

@Component({
  selector: 'm-standard-table',
  imports: [NgScrollbarModule, NgTemplateOutlet],
  templateUrl: './standard-table.component.html',
  host: {
    class:
      'bg-m0 flex min-h-0 flex-1 flex-col overflow-hidden rounded-m-lg shadow [container-type:inline-size]'
  }
})
export class StandardTableComponent {
  readonly isEmpty = input.required<boolean>();

  readonly emptyMessage = input.required<string>();

  protected readonly tableContent = contentChild.required(TemplateRef);

  protected readonly headerHeight = signal(0);

  private readonly table = viewChild<ElementRef<HTMLTableElement>>('table');

  constructor() {
    afterRenderEffect(onCleanup => {
      let header: HTMLTableSectionElement = this.table()?.nativeElement.tHead;

      if (!header) {
        return;
      }

      let measureHeader = (): void => {
        this.headerHeight.set(header.getBoundingClientRect().height);
      };

      measureHeader();

      let observer: ResizeObserver = new ResizeObserver(measureHeader);

      observer.observe(header, { box: 'border-box' });

      onCleanup(() => observer.disconnect());
    });
  }
}
