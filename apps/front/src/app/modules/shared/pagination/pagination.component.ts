import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type InputSignal,
  input,
  type OutputEmitterRef,
  output,
  type Signal
} from '@angular/core';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import {
  SearchablePickerComponent,
  type SearchablePickerOption
} from '../searchable-picker/searchable-picker.component';

type PaginationEntry = number | 'start-gap' | 'end-gap';

type PaginationChange = {
  pageNum: number;
  perPage: number;
};

@Component({
  selector: 'm-pagination',
  imports: [LoadingSpinnerComponent, SearchablePickerComponent],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'shrink-0' }
})
export class PaginationComponent {
  readonly currentPage: InputSignal<number> = input.required<number>();

  readonly perPage: InputSignal<number> = input.required<number>();

  readonly sort: InputSignal<string> = input<string>();

  readonly sortOptions: InputSignal<SearchablePickerOption[]> = input<
    SearchablePickerOption[]
  >([]);

  readonly total: InputSignal<number> = input.required<number>();

  readonly isLoading: InputSignal<boolean> = input(false);

  readonly pageChange: OutputEmitterRef<PaginationChange> =
    output<PaginationChange>();

  readonly sortChange: OutputEmitterRef<string> = output<string>();

  protected readonly pageSizeOptions: SearchablePickerOption[] = [
    { value: '10', label: '10' },
    { value: '25', label: '25' },
    { value: '50', label: '50' },
    { value: '100', label: '100' }
  ];

  protected readonly pageCount: Signal<number> = computed((): number => {
    let pageCount: number = Math.max(
      1,
      Math.ceil(this.total() / this.perPage())
    );

    return pageCount;
  });

  protected readonly previousPage: Signal<number> = computed((): number => {
    let previousPage: number = Math.min(
      this.currentPage() - 1,
      this.pageCount()
    );

    return previousPage;
  });

  protected readonly entries: Signal<PaginationEntry[]> = computed(() => {
    let pageCount: number = this.pageCount();

    if (pageCount <= 7) {
      let entries: number[] = Array.from(
        { length: pageCount },
        (_, index) => index + 1
      );

      return entries;
    }

    let currentPage: number = this.currentPage();

    // Near either end, fill the space that would otherwise hold an ellipsis.
    let first: number =
      currentPage <= 4 ? 2 : Math.min(currentPage - 1, pageCount - 4);

    let last: number =
      currentPage >= pageCount - 3
        ? pageCount - 1
        : Math.max(currentPage + 1, 5);

    let entries: PaginationEntry[] = [1];

    if (first > 2) {
      entries.push('start-gap');
    }

    for (let page = first; page <= last; page++) {
      entries.push(page);
    }

    if (last < pageCount - 1) {
      entries.push('end-gap');
    }

    entries.push(pageCount);

    return entries;
  });

  protected selectPage(item: { page: number }): void {
    let { page } = item;

    if (
      this.isLoading() ||
      page === this.currentPage() ||
      page < 1 ||
      page > this.pageCount()
    ) {
      return;
    }

    this.pageChange.emit({
      pageNum: page,
      perPage: this.perPage()
    });
  }

  protected selectPageSize(item: { value: string }): void {
    let { value } = item;

    let perPage: number = Number(value);

    let isPageSizeAvailable: boolean = this.pageSizeOptions.some(
      option => option.value === value
    );

    if (
      this.isLoading() ||
      perPage === this.perPage() ||
      !isPageSizeAvailable
    ) {
      return;
    }

    this.pageChange.emit({
      pageNum: 1,
      perPage: perPage
    });
  }
}
