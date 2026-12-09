import {
  afterRenderEffect,
  Directive,
  ElementRef,
  inject,
  type Signal,
  signal,
  type WritableSignal
} from '@angular/core';

@Directive({
  selector: 'thead[mDataTableHeader]',
  exportAs: 'mDataTableHeader'
})
export class DataTableHeaderDirective {
  private readonly element: ElementRef<HTMLTableSectionElement> =
    inject(ElementRef);

  private readonly headerHeight: WritableSignal<number> = signal(0);

  readonly height: Signal<number> = this.headerHeight.asReadonly();

  constructor() {
    afterRenderEffect(onCleanup => {
      let header: HTMLTableSectionElement = this.element.nativeElement;

      let observer: ResizeObserver = new ResizeObserver(() => {
        this.headerHeight.set(header.getBoundingClientRect().height);
      });

      observer.observe(header, { box: 'border-box' });

      onCleanup(() => observer.disconnect());
    });
  }
}
