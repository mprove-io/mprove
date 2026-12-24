import { A11yModule } from '@angular/cdk/a11y';
import { Dialog, type DialogRef } from '@angular/cdk/dialog';
import { type ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  effect,
  InjectionToken,
  inject,
  input,
  output,
  type Signal,
  signal,
  type TemplateRef,
  ViewContainerRef,
  viewChild
} from '@angular/core';
import uFuzzy from '@leeoniya/ufuzzy';
import { TippyDirective } from '@ngneat/helipopper';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { PopupDismissalService } from '#front/app/services/popup-dismissal.service';
import { DeleteIconComponent } from '../icons/delete-icon/delete-icon.component';
import { OverflowTooltipDirective } from '../overflow-tooltip.directive';
import { PopupDismissalDirective } from '../popup-dismissal.directive';

export const ULTRA_COMPACT_POPUP = new InjectionToken<boolean>(
  'ULTRA_COMPACT_POPUP'
);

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
  imports: [
    DeleteIconComponent,
    OverflowTooltipDirective,
    A11yModule,
    NgTemplateOutlet,
    OverlayModule,
    PopupDismissalDirective,
    TippyDirective
  ],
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
  readonly searchActionTemplate = input<TemplateRef<unknown>>();
  readonly optionActionTemplate =
    input<TemplateRef<{ $implicit: SearchablePickerOption }>>();
  readonly isOptionActionAlwaysVisible = input(false);
  readonly optionClass = input('');
  readonly footerTemplate = input<TemplateRef<unknown>>();
  readonly triggerTemplate = input<TemplateRef<unknown>>();
  readonly groupTemplate = input<TemplateRef<{ $implicit: string }>>();
  readonly triggerClass = input('');
  readonly searchFilter = input<SearchablePickerFilter>();
  readonly isMultiple = input(false);
  readonly selectedValues = input<string[]>([]);
  readonly selectedLabels = input<string[]>();
  readonly closeOnSelect = input(true);
  readonly value = input<string>();
  readonly label = input.required<string>();
  readonly showPopupTitle = input(false);
  readonly placeholder = input('Select');
  readonly searchPlaceholder = input('Search');
  readonly popupWidth = input<string>();
  readonly popupMinWidth = input<string>();
  readonly popupPaddingInline = input<string>();
  readonly compact = input(false, { transform: booleanAttribute });
  readonly fieldPicker = input(false, { transform: booleanAttribute });
  readonly ultraCompactPopup = input(
    inject(ULTRA_COMPACT_POPUP, { optional: true }) === true,
    { transform: booleanAttribute }
  );
  readonly resultListHeight = input<string>();
  readonly resultListMaxHeight = input<string>();
  readonly isInline = input(false);
  readonly isCentered = input(false);
  readonly useDialogSizing = input(false);
  readonly rightColumnGroup = input<string>();
  readonly useToolbarTextStyle = input(false);
  readonly isDisabled = input(false);
  readonly disabledTooltip = input('');
  readonly emptyMessage = input.required<string>();
  readonly isSearchEnabled = input(true);
  readonly isResultListScrollable = input(true);
  readonly showSelectedSummary = input(true);
  readonly showSelectedInList = input(true);
  readonly isTriggerToggleEnabled = input(false);
  readonly testId = input<string>();
  readonly align = input<'start' | 'end'>('end');
  readonly isSidePlacementPreferred = input(false);
  readonly coverTrigger = input(false);
  readonly sidePopupGap = input(8);
  readonly isOverlayReady = input(true);

  readonly opened = output<void>();
  readonly closed = output<void>();
  readonly searchChange = output<string>();
  readonly valueChange = output<string>();

  readonly pickerWidth: Signal<string> = computed(() =>
    this.fieldPicker() ? 'max-content' : this.popupWidth()
  );

  readonly positions = computed<ConnectedPosition[]>(() => {
    let verticalPositions: ConnectedPosition[] = [
      {
        originX: this.align(),
        originY: this.coverTrigger() ? 'top' : 'bottom',
        overlayX: this.align(),
        overlayY: 'top',
        offsetY: this.coverTrigger() ? 0 : 8
      },
      {
        originX: this.align(),
        originY: this.coverTrigger() ? 'bottom' : 'top',
        overlayX: this.align(),
        overlayY: 'bottom',
        offsetY: this.coverTrigger() ? 0 : -8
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
        offsetX: side === 'end' ? this.sidePopupGap() : -this.sidePopupGap()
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
      : this.options().find(option => option.value === value);

    if (isUndefined(option) && value) {
      option = { value: value, label: value };
    }

    return option;
  });

  readonly isSelectionShownSeparately = computed(
    () =>
      this.showSelectedSummary() &&
      (this.isInline() ||
        this.isMultiple() ||
        !this.closeOnSelect() ||
        !this.showSelectedInList())
  );

  readonly multipleSelectionLabel = computed(() => {
    let labels: string[] =
      this.selectedLabels() ??
      this.options()
        .filter(option => this.selectedValues().includes(option.value))
        .map(option => option.label);

    return labels.join(', ');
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

  private readonly popup = viewChild<ElementRef<HTMLDivElement>>('popup');
  private readonly searchInput =
    viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly searchResults =
    viewChild<ElementRef<HTMLDivElement>>('searchResults');
  private readonly trigger =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly centeredContent =
    viewChild<TemplateRef<unknown>>('centeredContent');
  private readonly dialog = inject(Dialog);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly popupDismissal = inject(PopupDismissalService);
  private dialogRef?: DialogRef;
  isOpen = false;
  searchWidth?: string;
  activeIndex = 0;

  constructor(private cd: ChangeDetectorRef) {
    afterRenderEffect(() => {
      if (this.isSearchEnabled()) {
        this.searchInput()?.nativeElement.focus();
      } else if (isUndefined(this.headerTemplate())) {
        this.searchResults()
          ?.nativeElement.querySelector<HTMLButtonElement>(
            '[data-picker-option]:not(:disabled)'
          )
          ?.focus();
      }
    });

    effect(() => {
      if (this.isDisabled() && this.dialogRef) {
        this.close();
      }
    });

    inject(DestroyRef).onDestroy(() => {
      this.isOpen = false;
      this.dialogRef?.close();
    });
  }

  open(): void {
    if (this.isOpen || this.isDisabled()) {
      return;
    }

    this.term.set('');
    this.searchWidth = undefined;
    this.activeIndex = 0;
    this.isOpen = true;

    if (this.isCentered() && !this.isInline()) {
      let dialog: DialogRef = this.dialog.open(this.centeredContent(), {
        viewContainerRef: this.viewContainerRef,
        ariaModal: true,
        autoFocus: this.isSearchEnabled()
          ? 'input[type="search"]'
          : 'first-tabbable',
        restoreFocus: this.trigger()?.nativeElement,
        disableClose: true,
        width: 'min(42rem, calc(100vw - 2rem))',
        maxHeight: 'min(34rem, calc(100dvh - 2rem))'
      });

      this.dialogRef = dialog;

      this.popupDismissal.opened({
        popup: dialog,
        close: () => dialog.close()
      });

      dialog.backdropClick.subscribe(event =>
        this.popupDismissal.dismiss({ popup: dialog, backdropEvent: event })
      );

      dialog.closed.subscribe(() => {
        this.popupDismissal.closed({ popup: dialog });
        this.dialogRef = undefined;
        this.close();
      });
    }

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

    let normalizedTerm: string = term.trim().toLowerCase();

    // Measure the full list before filtering, including any lazily loaded options.
    if (normalizedTerm === '') {
      this.searchWidth = undefined;
    } else if (
      this.pickerWidth() === 'max-content' &&
      isUndefined(this.searchWidth)
    ) {
      let popup: HTMLDivElement = this.popup()?.nativeElement;

      if (popup) {
        this.searchWidth = `${popup.getBoundingClientRect().width}px`;
      }
    }

    this.term.set(normalizedTerm);
    this.activeIndex = 0;
    this.searchChange.emit(term);
  }

  close(): void {
    if (!this.isOpen) {
      return;
    }

    if (this.dialogRef) {
      this.dialogRef.close();

      return;
    }

    this.isOpen = false;

    if (!this.isCentered()) {
      this.trigger()?.nativeElement.blur();
    }

    this.cd.markForCheck();
    this.closed.emit();
  }

  select(item: { value: string }): void {
    let { value } = item;

    if (this.isDisabled()) {
      return;
    }

    if (!this.isMultiple() && value === this.value()) {
      if (this.dialogRef) {
        this.close();
      }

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
      resultList.querySelectorAll('[data-picker-option]:not(:disabled)')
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
    let option: SearchablePickerOption = this.visibleOptions().find(
      option => !option.isDisabled
    );

    if (!isUndefined(option)) {
      this.select({ value: option.value });
    }
  }
}
