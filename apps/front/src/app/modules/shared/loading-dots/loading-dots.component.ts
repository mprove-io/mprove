import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'm-loading-dots',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status', 'aria-label': 'Working' },
  template: '<span></span><span></span><span></span>',
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      gap: 5px;
      width: 36px;
      height: 12px;
      color: #0084d1;
    }

    span {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
      animation: pulse 1s ease infinite;
    }

    span:first-child { animation-delay: -200ms; }
    span:nth-child(2) { animation-delay: -100ms; }

    @keyframes pulse {
      0%, 60%, 100% { transform: scale(1); }
      30% { transform: scale(0.01); }
    }

    @media (prefers-reduced-motion: reduce) {
      span { animation: none; }
    }
  `
})
export class LoadingDotsComponent {}
