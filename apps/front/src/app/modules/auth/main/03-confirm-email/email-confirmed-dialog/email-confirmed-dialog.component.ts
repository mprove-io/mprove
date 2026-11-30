import { Component, HostListener } from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { AuthCardComponent } from '../../../auth-card/auth-card.component';

@Component({
  selector: 'm-email-confirmed-dialog',
  templateUrl: './email-confirmed-dialog.component.html',
  imports: [AuthCardComponent]
})
export class EmailConfirmedDialogComponent {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  constructor(public ref: DialogRef) {}

  onOk() {
    this.ref.close();
  }
}
