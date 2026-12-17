import {
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  type OnDestroy
} from '@angular/core';
import { TippyDirective } from '@ngneat/helipopper';
import { TIPPY_CONFIG, type TippyProps } from '@ngneat/helipopper/config';
import tippy, { type Instance } from 'tippy.js';
import { getTooltipContainer } from '#front/app/functions/get-tooltip-container';

@Directive({
  selector: '[mOverflowTooltip]',
  host: {
    '(pointerenter)': 'schedule($event)',
    '(pointerleave)': 'dismiss()',
    '(pointerdown)': 'dismiss()',
    '(keydown.escape)': 'dismiss()'
  }
})
export class OverflowTooltipDirective implements OnDestroy {
  readonly mOverflowTooltip = input(true, { transform: booleanAttribute });

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly explanation: TippyDirective = inject(TippyDirective, {
    optional: true
  });
  private readonly tooltip: Partial<TippyProps> =
    inject(TIPPY_CONFIG).variations.tooltip;
  private timer?: number;
  private instance?: Instance;

  protected schedule(item: { pointerType: string }): void {
    let { pointerType } = item;

    if (pointerType === 'touch' || !this.mOverflowTooltip()) {
      return;
    }

    let delay: number = Array.isArray(this.tooltip.delay)
      ? this.tooltip.delay[0]
      : this.tooltip.delay;

    this.timer = window.setTimeout(() => this.show(), delay);
  }

  private show(): void {
    let host: HTMLElement = this.host;

    if (
      !host.isConnected ||
      (host.scrollWidth <= host.clientWidth &&
        host.scrollHeight <= host.clientHeight) ||
      (this.explanation?.isEnabled() &&
        (!!this.explanation.content() || this.explanation.useTextContent()))
    ) {
      return;
    }

    let text: string = host.innerText.trim();

    if (!text) {
      return;
    }

    // Keep the host available to conditional [tp] and support disabled buttons.
    this.instance = tippy(host.ownerDocument.createElement('span'), {
      ...this.tooltip,
      trigger: 'manual',
      getReferenceClientRect: () => host.getBoundingClientRect(),
      appendTo: getTooltipContainer({ reference: host }),
      content: text,
      allowHTML: false
    });

    this.instance.popper.classList.add(
      'tippy-variation-tooltip',
      '[overflow-wrap:anywhere]'
    );

    this.instance.show();
  }

  protected dismiss(): void {
    window.clearTimeout(this.timer);

    this.instance?.destroy();

    this.instance = undefined;
  }

  ngOnDestroy(): void {
    this.dismiss();
  }
}
