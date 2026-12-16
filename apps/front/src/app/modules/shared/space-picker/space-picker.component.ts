import {
  Component,
  computed,
  input,
  model,
  output,
  viewChild
} from '@angular/core';
import { EMPTY_SPACE, EMPTY_SPACE_NAME } from '#common/constants/top-front';
import type { Space } from '#common/types/blockml/parts/space';
import type { SpaceExtra } from '#common/types/front/ui/space-extra';
import { getEditSpace } from '#front/app/functions/space/get-edit-space';
import { makeSpaceExtras } from '#front/app/functions/space/make-space-extras';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';

@Component({
  selector: 'm-space-picker',
  standalone: false,
  templateUrl: './space-picker.component.html',
  host: { class: 'contents' }
})
export class SpacePickerComponent {
  readonly pickerId = input.required<string>();
  readonly spaces = input.required<Space[]>();
  readonly canChangeSpace = input.required<boolean>();
  readonly selectedSpace = model.required<string>();
  readonly spaceChange = output<void>();

  readonly spaceSelect = viewChild.required<FormPickerComponent>('spaceSelect');

  readonly emptySpace: SpaceExtra = {
    ...EMPTY_SPACE,
    label: 'None'
  };

  readonly spacesPlusEmpty = computed(() => {
    let spaceExtras: SpaceExtra[] = makeSpaceExtras({
      spaces: (this.spaces() ?? []).filter(
        x => getEditSpace({ space: x.space }) !== EMPTY_SPACE_NAME
      )
    });

    spaceExtras.unshift(this.emptySpace);

    return spaceExtras;
  });

  close() {
    this.spaceSelect().close();
  }
}
