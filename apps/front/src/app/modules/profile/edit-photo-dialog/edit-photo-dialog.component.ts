import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit,
  signal,
  type WritableSignal
} from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { NgxImageCompressService } from 'ngx-image-compress';
import { ImageCropperComponent } from 'ngx-image-cropper';
import { take, tap } from 'rxjs/operators';
import type { ToBackendSetAvatarOutput } from '#common/types/backend/routes/avatars/set-avatar/set-avatar-output';
import type { ToBackendSetAvatarRequest } from '#common/types/backend/routes/avatars/set-avatar/set-avatar-request';
import { OverflowTooltipDirective } from '#front/app/modules/shared/overflow-tooltip.directive';
import { NavQuery } from '#front/app/queries/nav.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type EditPhotoDialogData = {
  apiService: ApiService;
};

@Component({
  selector: 'm-edit-photo-dialog',
  templateUrl: './edit-photo-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, ImageCropperComponent, OverflowTooltipDirective]
})
export class EditPhotoDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  imageChangedEvent: any = '';
  croppedImage = '';
  readonly compressedImage: WritableSignal<string> = signal('');
  showCropper = false;

  readonly avatarSmall$ = this.navQuery.avatarSmall$;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<EditPhotoDialogData>,
    private navQuery: NavQuery,
    private imageCompressService: NgxImageCompressService
  ) {}

  ngOnInit(): void {
    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  fileChangeEvent(event: any): void {
    this.croppedImage = '';
    this.compressedImage.set('');
    this.imageChangedEvent = event;
  }

  async imageCropped(item: { base64?: string }): Promise<void> {
    let { base64 } = item;

    if (!base64) {
      return;
    }

    this.croppedImage = base64;
    this.compressedImage.set('');

    let compressedImage: string = await this.imageCompressService.compressFile(
      base64,
      -2,
      25,
      100
    );

    if (this.croppedImage === base64) {
      this.compressedImage.set(compressedImage);
    }
  }

  imageLoaded() {
    this.showCropper = true;
  }

  cropperReady(sourceImageDimensions: any) {}

  loadImageFailed() {
    console.log('Image load failed');
  }

  save(item: { avatarSmall: string }): void {
    let { avatarSmall } = item;

    this.ref.close();

    let payload: ToBackendSetAvatarRequest['input'] = {
      avatarSmall: avatarSmall,
      avatarBig: undefined
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendSetAvatar',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendSetAvatarOutput = resp.output;

          this.navQuery.updatePart({
            avatarSmall: output.avatarSmall,
            avatarBig: output.avatarBig
          });
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  cancel() {
    this.ref.close();
  }
}
