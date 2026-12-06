import { CdkMenuTrigger } from '@angular/cdk/menu';
import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  Directive,
  ElementRef,
  type InputSignal,
  inject,
  input,
  Renderer2,
  signal,
  type WritableSignal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, merge, type Observable } from 'rxjs';
import { filter, finalize, take, takeUntil } from 'rxjs/operators';

@Directive({
  selector: 'button[cdkMenuTriggerFor][mDeferredMenuTrigger]',
  exportAs: 'mDeferredMenuTrigger'
})
export class DeferredMenuTriggerDirective {
  readonly load: InputSignal<Observable<unknown>> = input.required({
    alias: 'mDeferredMenuTrigger'
  });

  readonly isLoading: WritableSignal<boolean> = signal(false);

  private readonly trigger: CdkMenuTrigger = inject(CdkMenuTrigger, {
    self: true
  });

  private readonly button: HTMLButtonElement =
    inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  private readonly document: Document = inject(DOCUMENT);

  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  constructor() {
    let renderer: Renderer2 = inject(Renderer2);

    // Intercept opening only; CDK still handles interaction with the open menu.
    this.destroyRef.onDestroy(
      renderer.listen(
        this.button,
        'click',
        (event: MouseEvent) =>
          this.requestOpen({ event: event, isLast: false }),
        { capture: true }
      )
    );

    this.destroyRef.onDestroy(
      renderer.listen(
        this.button,
        'keydown',
        (event: KeyboardEvent) => {
          if (
            ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key) &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey
          ) {
            this.requestOpen({ event: event, isLast: event.key === 'ArrowUp' });
          }
        },
        { capture: true }
      )
    );
  }

  private requestOpen(item: {
    event: MouseEvent | KeyboardEvent;
    isLast: boolean;
  }): void {
    let { event, isLast } = item;

    if (this.trigger.isOpen() || this.button.disabled) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();

    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);

    let leave$: Observable<Event> = merge(
      fromEvent<Event>(this.document, 'pointerdown', { capture: true }),
      fromEvent<Event>(this.document, 'focusin', { capture: true })
    ).pipe(
      filter(
        event =>
          event.target instanceof Node && !this.button.contains(event.target)
      )
    );

    let escape$: Observable<KeyboardEvent> = fromEvent<KeyboardEvent>(
      this.document,
      'keydown',
      { capture: true }
    ).pipe(filter(event => event.key === 'Escape'));

    this.load()
      .pipe(
        take(1),
        takeUntil(merge(leave$, escape$)),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe(() => {
        this.isLoading.set(false);

        if (this.button.disabled || this.button.getClientRects().length === 0) {
          return;
        }

        this.trigger.open();

        let menu: ReturnType<CdkMenuTrigger['getMenu']> =
          this.trigger.getMenu();

        if (isLast) {
          menu?.focusLastItem('keyboard');
        } else {
          menu?.focusFirstItem(
            event.detail === 0 || event.type === 'keydown'
              ? 'keyboard'
              : 'mouse'
          );
        }
      });
  }
}
