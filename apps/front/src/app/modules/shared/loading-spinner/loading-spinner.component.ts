import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type InputSignal,
  inject,
  input,
  type Signal
} from '@angular/core';
import { SpinnerService } from '#front/app/services/spinner.service';

const loadingSpinnerSizeValues = ['small', 'medium', 'large'] as const;

type LoadingSpinnerSize = (typeof loadingSpinnerSizeValues)[number];

@Component({
  selector: 'm-loading-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    'aria-label': 'Loading',
    '[attr.data-size]': 'size()',
    '[class.named]': '!!name()',
    '[style.display]': 'isVisible() ? null : "none"'
  },
  template: '<span aria-hidden="true"></span>',
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      align-items: center;
      vertical-align: middle;
      --diameter: 20px;
      --stroke: 2.5px;
    }

    :host([data-size='small']) {
      --diameter: 14px;
      --stroke: 2px;
    }

    :host([data-size='large']) {
      --diameter: 32px;
      --stroke: 4px;
    }

    :host(.named) {
      position: absolute;
      inset: 0;
      justify-content: center;
      z-index: 10;
    }

    span {
      box-sizing: border-box;
      flex: none;
      width: var(--diameter);
      height: var(--diameter);
      border: var(--stroke) solid var(--loading-track, #0084d133);
      border-top-color: var(--loading-color, #0084d1);
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (prefers-reduced-motion: reduce) {
      span { animation: none; }
    }
  `
})
export class LoadingSpinnerComponent {
  private readonly spinnerService: SpinnerService = inject(SpinnerService);

  readonly size: InputSignal<LoadingSpinnerSize> =
    input<LoadingSpinnerSize>('medium');

  readonly name: InputSignal<string> = input<string>();

  protected readonly isVisible: Signal<boolean> = computed(() => {
    let name: string = this.name();

    let isVisible: boolean =
      !name || this.spinnerService.isLocalVisible({ name: name });

    return isVisible;
  });
}
