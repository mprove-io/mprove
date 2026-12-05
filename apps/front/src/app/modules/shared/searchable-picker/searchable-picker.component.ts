import {
  A11yModule,
  type InputModality,
  InputModalityDetector
} from '@angular/cdk/a11y';
import { type ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  type ElementRef,
  input,
  output,
  type Signal,
  signal,
  type TemplateRef,
  viewChild
} from '@angular/core';
import uFuzzy from '@leeoniya/ufuzzy';
import { TippyDirective } from '@ngneat/helipopper';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';

export type SearchablePickerOption = {
  value: string;
  label: string;
  name?: string;
  searchValue?: string;
  iconPath?: string;
  group?: string;
  isDisabled?: boolean;
};

type SearchablePickerOptionGroup = {
  label?: string;
  startIndex: number;
  options: SearchablePickerOption[];
};

type SearchablePickerFilter = (
  term: string,
  option: SearchablePickerOption
) => boolean;

@Component({
  selector: 'm-searchable-picker',
  imports: [A11yModule, NgTemplateOutlet, OverlayModule, TippyDirective],
  templateUrl: './searchable-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SearchablePickerComponent {
  readonly options = input.required<SearchablePickerOption[]>();
  readonly optionTemplate =
    input<
      TemplateRef<{
        $implicit: SearchablePickerOption;
        isTrigger: boolean;
      }>
    >();
  readonly headerTemplate = input<TemplateRef<unknown>>();
  readonly footerTemplate = input<TemplateRef<unknown>>();
  readonly triggerTemplate = input<TemplateRef<unknown>>();
  readonly groupTemplate = input<TemplateRef<{ $implicit: string }>>();
  readonly triggerClass = input('');
  readonly searchFilter = input<SearchablePickerFilter>();
  readonly isMultiple = input(false);
  readonly selectedValues = input<string[]>([]);
  readonly closeOnSelect = input(true);
  readonly value = input<string>();
  readonly label = input.required<string>();
  readonly placeholder = input('');
  readonly popupWidth = input<string>();
  readonly isInline = input(false);
  readonly useDialogSizing = input(false);
  readonly isCompact = input(false);
  readonly rightColumnGroup = input<string>();
  readonly useToolbarTextStyle = input(false);
  readonly isDisabled = input(false);
  readonly disabledTooltip = input('');
  readonly emptyMessage = input.required<string>();
  readonly isSearchEnabled = input(true);
  readonly isResultListScrollable = input(true);
  readonly showSelectedSummary = input(true);
  readonly showSelectedInList = input(false);
  readonly isTriggerToggleEnabled = input(false);
  readonly testId = input<string>();
  readonly align = input<'start' | 'end'>('end');
  readonly isSidePlacementPreferred = input(false);
  readonly restoreTriggerFocus = input(true);
  readonly opened = output<void>();
  readonly closed = output<void>();
  readonly searchChange = output<string>();
  readonly valueChange = output<string>();
  readonly isTriggerFocusRestored = signal(false);

  readonly positions = computed<ConnectedPosition[]>(() => {
    let verticalPositions: ConnectedPosition[] = [
      {
        originX: this.align(),
        originY: 'bottom',
        overlayX: this.align(),
        overlayY: 'top',
        offsetY: 8
      },
      {
        originX: this.align(),
        originY: 'top',
        overlayX: this.align(),
        overlayY: 'bottom',
        offsetY: -8
      }
    ];

    if (!this.isSidePlacementPreferred()) {
      return verticalPositions;
    }

    let sidePositions: ConnectedPosition[] = (
      ['end', 'start'] satisfies ConnectedPosition['originX'][]
    ).flatMap(side =>
      (
        ['top', 'center', 'bottom'] satisfies ConnectedPosition['originY'][]
      ).map(alignment => ({
        originX: side,
        originY: alignment,
        overlayX: side === 'end' ? 'start' : 'end',
        overlayY: alignment,
        offsetX: side === 'end' ? 8 : -8
      }))
    );

    let positions: ConnectedPosition[] = [
      ...sidePositions,
      ...verticalPositions
    ];

    return positions;
  });

  private readonly fuzzy = new uFuzzy({});
  private readonly term = signal('');
  private readonly labels = computed(() =>
    this.options().map(option => option.label)
  );

  readonly selectedOption: Signal<SearchablePickerOption> = computed(() => {
    let value: string = this.value();

    let option: SearchablePickerOption = isUndefined(value)
      ? undefined
      : (this.options().find(option => option.value === value) ?? {
          value: value,
          label: value
        });

    return option;
  });

  readonly visibleOptions: Signal<SearchablePickerOption[]> = computed(() => {
    let query: string = this.term();
    let value: string = this.value();
    let isSelectedInList: boolean = this.showSelectedInList();
    let options: SearchablePickerOption[] = this.options();

    let searchFilter: SearchablePickerFilter = this.searchFilter();

    let indexSet: Set<number> =
      query === '' || searchFilter
        ? undefined
        : new Set(this.fuzzy.filter(this.labels(), query));

    let visibleOptions: SearchablePickerOption[] = options.filter(
      (option, index) =>
        (isSelectedInList || option.value !== value) &&
        (query === '' ||
          (searchFilter
            ? searchFilter(query, option)
            : indexSet.has(index) ||
              (option.searchValue ?? option.value)
                .toLowerCase()
                .includes(query)))
    );

    return visibleOptions;
  });

  readonly visibleGroups: Signal<SearchablePickerOptionGroup[]> = computed(
    () => {
      let optionsByGroup = new Map<string, SearchablePickerOption[]>();

      this.visibleOptions().forEach(option => {
        let options: SearchablePickerOption[] = optionsByGroup.get(
          option.group
        );

        if (isUndefined(options)) {
          optionsByGroup.set(option.group, [option]);
        } else {
          options.push(option);
        }
      });

      let startIndex = 0;

      let groups: SearchablePickerOptionGroup[] = Array.from(
        optionsByGroup,
        ([label, options]) => {
          let group: SearchablePickerOptionGroup = {
            label: label,
            startIndex: startIndex,
            options: options
          };

          startIndex += options.length;

          return group;
        }
      );

      return groups;
    }
  );

  private readonly searchInput =
    viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly searchResults =
    viewChild<ElementRef<HTMLDivElement>>('searchResults');
  private readonly trigger =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  isOpen = false;
  activeIndex = 0;

  constructor(
    private inputModalityDetector: InputModalityDetector,
    private cd: ChangeDetectorRef
  ) {
    afterRenderEffect(() => {
      if (this.isSearchEnabled()) {
        this.searchInput()?.nativeElement.focus();
      } else if (isUndefined(this.headerTemplate())) {
        this.searchResults()
          ?.nativeElement.querySelector<HTMLButtonElement>(
            'button:not(:disabled)'
          )
          ?.focus();
      }
    });
  }

  open(): void {
    if (this.isOpen || this.isDisabled()) {
      return;
    }

    if (!this.restoreTriggerFocus()) {
      this.trigger()?.nativeElement.blur();
    }

    this.term.set('');
    this.activeIndex = 0;
    this.isOpen = true;
    this.cd.markForCheck();
    this.opened.emit();
  }

  toggle(): void {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  closeOnOutsideClick(item: { event: MouseEvent }): void {
    let { event } = item;

    if (
      this.isTriggerToggleEnabled() &&
      !event.composedPath().includes(this.trigger()?.nativeElement)
    ) {
      this.close();
    }
  }

  search(item: { term: string }): void {
    let { term } = item;

    this.term.set(term.trim().toLowerCase());
    this.activeIndex = 0;
    this.searchChange.emit(term);
  }

  close(): void {
    if (!this.isOpen) {
      return;
    }

    this.isOpen = false;
    this.cd.markForCheck();
    this.closed.emit();

    let modality: InputModality = this.inputModalityDetector.mostRecentModality;

    if (
      !this.restoreTriggerFocus() ||
      modality === 'mouse' ||
      modality === 'touch'
    ) {
      this.trigger()?.nativeElement.blur();
    } else {
      this.isTriggerFocusRestored.set(true);
      this.trigger()?.nativeElement.focus();
    }
  }

  select(item: { value: string }): void {
    let { value } = item;

    if (this.isDisabled() || (!this.isMultiple() && value === this.value())) {
      return;
    }

    if (!this.isInline() && !this.isMultiple() && this.closeOnSelect()) {
      this.close();
    }

    this.valueChange.emit(value);
  }

  moveFocus(item: { event: KeyboardEvent; resultList: HTMLDivElement }): void {
    let { event, resultList } = item;

    let input: HTMLInputElement = this.searchInput()?.nativeElement;

    if (event.isComposing) {
      return;
    }

    if (event.target === input && event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      this.selectFirst();

      return;
    }

    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(event.key) < 0) {
      return;
    }

    let buttons: HTMLButtonElement[] = Array.from(
      resultList.querySelectorAll('button:not(:disabled)')
    );

    if (event.target === input) {
      if (event.key === 'ArrowDown' && buttons.length > 0) {
        event.preventDefault();
        buttons[0].focus();
      }

      return;
    }

    let index: number = buttons.findIndex(button => button === event.target);

    if (index < 0) {
      return;
    }

    event.preventDefault();

    if (event.key === 'ArrowDown') {
      buttons[index + 1]?.focus();
    } else if (event.key === 'ArrowUp') {
      (buttons[index - 1] ?? input)?.focus();
    } else if (event.key === 'Home') {
      buttons[0]?.focus();
    } else if (event.key === 'End') {
      buttons[buttons.length - 1]?.focus();
    }
  }

  private selectFirst(): void {
    let value: string = this.value();

    let option: SearchablePickerOption = this.visibleOptions().find(
      option => !option.isDisabled && option.value !== value
    );

    if (!isUndefined(option)) {
      this.select({ value: option.value });
    }
  }
}
