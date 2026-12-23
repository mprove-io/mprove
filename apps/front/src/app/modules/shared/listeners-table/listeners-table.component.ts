import {
  Component,
  HostListener,
  input,
  type TemplateRef,
  viewChildren
} from '@angular/core';
import uFuzzy from '@leeoniya/ufuzzy';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ReportField } from '#common/types/blockml/parts/report/report-field';
import type { RowX2 } from '#common/types/front/report/row/row-x-2';
import type { TileX2 } from '#common/types/front/tile/tile-x-2';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';

@Component({
  standalone: false,
  selector: 'm-listeners-table',
  templateUrl: './listeners-table.component.html',
  host: { class: 'flex min-h-0 flex-1 flex-col' }
})
export class ListenersTableComponent {
  readonly rows = input.required<(TileX2 | RowX2)[]>();

  readonly fields = input.required<ReportField[]>();

  readonly firstHeader = input.required<string>();

  readonly rowLabel =
    input.required<TemplateRef<{ $implicit: TileX2 | RowX2 }>>();

  readonly fieldHeader =
    input.required<TemplateRef<{ $implicit: ReportField }>>();

  private readonly fieldSelectElements =
    viewChildren<FormPickerComponent>('fieldSelect');

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.fieldSelectElements().forEach(element => {
      element.close();
    });
  }

  removeListener(item: {
    event: MouseEvent;
    mappings: string[];
    index: number;
  }) {
    let { event, mappings, index } = item;

    event.stopPropagation();

    mappings.splice(index, 1);
  }

  readonly fieldSearchFn = (term: string, modelField: ModelField): boolean => {
    let haystack: string[] = [
      isDefinedAndNotEmpty(modelField.groupLabel)
        ? `${modelField.topLabel} ${modelField.groupLabel} - ${modelField.label}`
        : `${modelField.topLabel} ${modelField.label}`
    ];

    let uf: uFuzzy = new uFuzzy({});

    let indices: number[] = uf.filter(haystack, term);

    let isMatch: boolean = indices != null && indices.length > 0;

    return isMatch;
  };
}
