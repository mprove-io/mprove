import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  forwardRef,
  input,
  output,
  type Signal,
  signal,
  type TemplateRef,
  viewChild
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { Subject } from 'rxjs';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { OverflowTooltipDirective } from '../overflow-tooltip.directive';
import {
  SearchablePickerComponent,
  type SearchablePickerOption
} from '../searchable-picker/searchable-picker.component';

type FormPickerEntry<T> = SearchablePickerOption & {
  item?: T;
  modelValue: unknown;
};

type FormPickerItemTemplate = TemplateRef<{ item: unknown }>;

@Component({
  selector: 'm-form-picker',
  imports: [
    LoadingSpinnerComponent,
    NgTemplateOutlet,
    SearchablePickerComponent,
    OverflowTooltipDirective
  ],
  templateUrl: './form-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormPickerComponent),
      multi: true
    }
  ],
  host: {
    class: 'form-picker',
    '(focusout)': 'markTouched()'
  }
})
export class FormPickerComponent<T = unknown> implements ControlValueAccessor {
  readonly items = input<readonly T[]>([]);
  readonly bindLabel = input('');
  readonly bindValue = input('');
  readonly groupBy = input('');
  readonly label = input('');
  readonly showPopupTitle = input(false, { transform: booleanAttribute });
  readonly placeholder = input('');
  readonly selectionPlaceholder = input('Select');
  readonly searchPlaceholder = input('Search');
  readonly disabled = input(false);
  readonly loading = input<boolean>();
  readonly waitForLoad = input(false);
  readonly showLoadingIndicator = input(true);
  readonly reserveLoadingSpace = input(false, { transform: booleanAttribute });
  readonly searchable = input(true);
  readonly multiple = input(false);
  readonly clearable = input(false);
  readonly notFoundText = input('No items found');
  readonly sidePlacement = input(false);
  readonly coverTrigger = input(false);
  readonly isCentered = input(false);
  readonly popupWidth = input<string>();
  readonly popupMinWidth = input<string>();
  readonly popupPaddingInline = input<string>();
  readonly compact = input(false, { transform: booleanAttribute });
  readonly fieldPicker = input(false, { transform: booleanAttribute });
  readonly resultListHeight = input<string>();
  readonly resultListMaxHeight = input<string>();
  readonly searchFn = input<(term: string, item: T) => boolean>();
  readonly typeahead = input<Subject<string>>();

  readonly change = output<T>();
  readonly selectionChange = output<void>();
  readonly opened = output<void>({ alias: 'open' });
  readonly closed = output<void>({ alias: 'close' });
  readonly searched = output<{ term: string }>({ alias: 'search' });

  readonly optionTemplate =
    contentChild<FormPickerItemTemplate>('pickerOption');
  readonly optionActionTemplate = contentChild<FormPickerItemTemplate>(
    'pickerOptionActions'
  );
  readonly labelTemplate = contentChild<FormPickerItemTemplate>('pickerLabel');
  readonly selectionTemplate =
    contentChild<TemplateRef<unknown>>('pickerSelection');
  readonly headerTemplate = contentChild<TemplateRef<unknown>>('pickerHeader');
  readonly searchActionTemplate =
    contentChild<TemplateRef<unknown>>('pickerSearchAction');
  readonly groupTemplate =
    contentChild<TemplateRef<{ group: string }>>('pickerGroup');
  readonly placeholderTemplate =
    contentChild<TemplateRef<unknown>>('pickerPlaceholder');
  readonly footerTemplate = contentChild<TemplateRef<unknown>>('pickerFooter');
  private readonly picker = viewChild(SearchablePickerComponent);

  private readonly modelValue = signal<unknown>(undefined);
  private readonly isFormDisabled = signal(false);
  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  readonly isDisabled = computed(
    () => this.disabled() || this.isFormDisabled()
  );

  readonly options: Signal<FormPickerEntry<T>[]> = computed(() => {
    let bindLabel: string = this.bindLabel();

    let bindValue: string = this.bindValue();

    let groupBy: string = this.groupBy();

    return (this.items() ?? []).map((item, index) => {
      let label: string = String(
        (bindLabel ? this.getProperty({ item: item, key: bindLabel }) : item) ??
          ''
      );

      let modelValue: unknown = bindValue
        ? this.getProperty({ item: item, key: bindValue })
        : item;

      let group: unknown =
        groupBy && this.getProperty({ item: item, key: groupBy });

      return {
        value: String(index),
        label: label,
        searchValue: label,
        group: group ? String(group) : undefined,
        isDisabled: this.getProperty({ item: item, key: 'disabled' }) === true,
        item: item,
        modelValue: modelValue
      };
    });
  });

  readonly selected: Signal<FormPickerEntry<T>[]> = computed(() => {
    let modelValue: unknown = this.modelValue();

    let values: unknown[] = this.multiple()
      ? Array.isArray(modelValue)
        ? modelValue
        : []
      : modelValue == null
        ? []
        : [modelValue];

    return values.map(
      value =>
        this.options().find(option => option.modelValue === value) ?? {
          value: '',
          label: String(value),
          modelValue: value
        }
    );
  });

  readonly selectedValues = computed(() =>
    this.selected().map(option => option.value)
  );

  readonly selectedLabels = computed(() =>
    this.selected().map(option => option.label)
  );

  readonly filterOption = (
    term: string,
    option: SearchablePickerOption
  ): boolean => {
    if (this.typeahead()) {
      return true;
    }

    let entry: FormPickerEntry<T> = this.getEntry({ value: option.value });

    let searchFn: (term: string, item: T) => boolean = this.searchFn();

    let isMatch: boolean = searchFn
      ? searchFn(term, entry.item)
      : option.label.toLowerCase().includes(term);

    return isMatch;
  };

  writeValue(value: unknown): void {
    this.modelValue.set(value);
  }

  registerOnChange(callback: (value: unknown) => void): void {
    this.onChange = callback;
  }

  registerOnTouched(callback: () => void): void {
    this.onTouched = callback;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isFormDisabled.set(isDisabled);
  }

  close(): void {
    this.picker()?.close();
  }

  markTouched(): void {
    this.onTouched();
  }

  onOpen(): void {
    this.typeahead()?.next('');
    this.opened.emit();
  }

  onClose(): void {
    this.markTouched();
    this.closed.emit();
  }

  onSearch(item: { term: string }): void {
    let { term } = item;

    this.searched.emit({ term: term });
    this.typeahead()?.next(term);
  }

  getEntry(item: { value: string }): FormPickerEntry<T> {
    let { value } = item;

    let entry: FormPickerEntry<T> = this.options()[Number(value)];

    return entry;
  }

  select(item: { value: string }): void {
    let entry: FormPickerEntry<T> = this.getEntry({ value: item.value });

    if (this.multiple()) {
      let selected: FormPickerEntry<T>[] = this.selected();

      let selectionIndex: number = selected.findIndex(
        option => option.modelValue === entry.modelValue
      );

      if (selectionIndex < 0) {
        this.updateSelection({ entries: [...selected, entry] });
      } else {
        this.removeChip({ index: selectionIndex });
      }
    } else {
      this.updateSelection({ entries: [entry] });
      this.close();
    }
  }

  clear(): void {
    this.updateSelection({ entries: [] });
  }

  removeChip(item: { index: number }): void {
    let { index } = item;

    this.updateSelection({
      entries: this.selected().filter((_, i) => i !== index)
    });
  }

  private updateSelection(item: { entries: FormPickerEntry<T>[] }): void {
    let { entries } = item;

    let value: unknown = this.multiple()
      ? entries.map(entry => entry.modelValue)
      : (entries[0]?.modelValue ?? null);

    this.modelValue.set(value);
    this.onChange(value);
    this.markTouched();
    if (this.multiple()) {
      this.selectionChange.emit();
    } else {
      this.change.emit(entries[0]?.item);
    }
  }

  private getProperty(item: { item: unknown; key: string }): unknown {
    let object: unknown = item.item;

    let value: unknown =
      typeof object === 'object' && object !== null
        ? (object as Record<string, unknown>)[item.key]
        : undefined;

    return value;
  }
}
