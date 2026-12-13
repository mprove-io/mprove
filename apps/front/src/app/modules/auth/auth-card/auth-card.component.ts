import {
  afterRenderEffect,
  Component,
  type ElementRef,
  Input,
  input,
  ViewEncapsulation,
  viewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PATH_LOGIN, PATH_REGISTER } from '#common/constants/top';
import { SharedModule } from '../../shared/shared.module';

@Component({
  selector: 'm-auth-card',
  imports: [RouterLink, SharedModule],
  templateUrl: './auth-card.component.html',
  styleUrl: './auth-card.component.scss',
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'bg-m1',
    '[class.auth-anchored]': 'entry || isPositionAnchored',
    '[class.auth-dialog]': 'isDialog'
  }
})
export class AuthCardComponent {
  @Input({ required: true }) title: string;

  @Input() entry?: 'login' | 'register';

  @Input() status?: 'email' | 'success';

  @Input() titleTestId?: string;

  readonly isBusy = input(false);

  private readonly busyOverlay =
    viewChild.required<ElementRef<HTMLDialogElement>>('busyOverlay');

  @Input() isPositionAnchored = false;

  @Input() isDialog = false;

  readonly loginLink: string = `/${PATH_LOGIN}`;

  readonly registerLink: string = `/${PATH_REGISTER}`;

  constructor() {
    afterRenderEffect(() => {
      let overlay: HTMLDialogElement = this.busyOverlay().nativeElement;

      if (this.isBusy() && !overlay.open) {
        overlay.showModal();
      } else if (!this.isBusy() && overlay.open) {
        overlay.close();
      }
    });
  }
}
