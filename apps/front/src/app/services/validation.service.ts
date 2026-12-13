import { Injectable } from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { formatSpecifier } from 'd3-format';
import { MyRegex } from '#common/classes/my-regex/my-regex';
import { getGivenValueValidationError } from '#common/functions/get-given-value-validation-error/get-given-value-validation-error';
import { getMotherduckDatabaseWrongChars } from '#common/functions/get-motherduck-database-wrong-chars/get-motherduck-database-wrong-chars';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { isUndefinedOrEmpty } from '#common/functions/is-undefined-or-empty/is-undefined-or-empty';
import type { GivenType } from '#common/types/backend/parts/given/given-type';

@Injectable({ providedIn: 'root' })
export class ValidationService {
  constructor() {}

  static getValidatorErrorMessage(validatorName: string, validatorValue?: any) {
    let config = new Map([
      ['noPasswordMatch', 'Passwords do not match'],
      ['required', 'Required'],
      ['minlength', `Minimum length: ${validatorValue.requiredLength}`],
      ['maxlength', `Maximum length: ${validatorValue.requiredLength}`],
      ['min', `Min value: ${validatorValue.min}`],
      ['max', `Max value: ${validatorValue.max}`],
      [
        'modelLimitExceedsContext',
        `Value must be less than or equal to context window (${validatorValue.contextLimit})`
      ],
      ['email', 'Invalid email address'],
      ['isCurrentOrgOwner', 'This user is already the owner'],
      ['pattern', 'Invalid pattern'],
      ['apiUrlInvalid', 'Enter a valid URL'],
      ['apiUrlProtocolMustBeHttpsOrHttp', 'URL must use HTTPS or HTTP'],
      [
        'openAiCompatibleBaseUrlIncludesChatCompletions',
        'Enter the API base URL without /chat/completions'
      ],
      [
        'isNotDayOfWeekIndexValues',
        'Should be Day of week indexes separated by comma'
      ],
      ['isNotNumberValues', 'Should be Numbers separated by comma'],
      ['isNotLowerCaseValues', 'Must be lowercase'],
      ['isNotNumber', 'Is not a number'],
      ['isNotInteger', 'integer'],
      ['isNotZeroToThreeDigitsInteger', '0-999'],
      ['isNotZero', 'Cannot be 0'],
      ['containsThreeUnderscores', 'File name cannot contain "___"'],
      ['moreThenOneMB', 'Text must be < 1mb'],
      ['projectNameIsNotUnique', 'Project name already exists'],
      ['projectNameIsNotValid', 'Project name is not valid'],
      ['wrongTimestamp', 'Wrong timestamp value'],
      ['wrongFormatNumber', 'Wrong format number'],
      ['titleIsNotUnique', 'Tile title must be unique for dashboard'],
      ['connectionNameWrongChars', 'Use only "a-z0-9_" chars'],
      [
        'providerNameWrongChars',
        'Start with a-z or 0-9 and use only a-z, 0-9, -, _'
      ],
      ['fileNameWrongChars', 'Use only "a-z0-9_" chars'],
      ['envVariableNameWrongChars', 'Use only "A-Z0-9_" chars'],
      ['givenIdWrongChars', 'Start with A-Z or _ and use only A-Z, 0-9, _'],
      ['wrongGivenValue', validatorValue?.message ?? 'Wrong given value'],
      ['roleIdWrongChars', 'Start with a-z or _ and use only a-z, 0-9, _'],
      [
        'labelIsNotUnique',
        'Filter label must be unique for filter labels and Ids'
      ],
      ['motherduckDatabaseWrongChars', 'Use only "a-zA-Z0-9_-" chars'],
      ['gitUrlNotStartWithGitAt', 'Must start with "git@"']
    ]);

    return config.get(validatorName);
  }

  static passwordMatchValidator(
    group: AbstractControl
  ): ValidationErrors | null {
    const newPassword: string = group.get('newPassword').value;
    const confirmPassword: string = group.get('confirmPassword').value;
    if (newPassword !== confirmPassword) {
      group.get('confirmPassword').setErrors({ noPasswordMatch: true });
    }
    return null;
  }

  static dayOfWeekIndexValuesValidator(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (control.value.match(MyRegex.IS_DAY_OF_WEEK_INDEX_VALUES())) {
      return null;
    } else {
      return { isNotDayOfWeekIndexValues: true };
    }
  }

  static lowerCaseValidator(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (control.value.match(MyRegex.HAS_UPPERCASE_VALUES())) {
      return { isNotLowerCaseValues: true };
    } else {
      return null;
    }
  }

  static numberValuesOrEmptyValidator(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (control.value.match(MyRegex.IS_NUMBER_VALUES())) {
      return null;
    } else {
      return { isNotNumberValues: true };
    }
  }

  static timestampValidator(control: AbstractControl<string>) {
    let value = control.value;

    if (isUndefinedOrEmpty(value)) {
      return null;
    }

    if (value.endsWith('.')) {
      return { wrongTimestamp: true };
    } else if (value.match(MyRegex.IS_TIMESTAMP())) {
      // Additional validation for date correctness (e.g., leap years, month lengths)
      let [datePart, timePart] = value.replace('T', ' ').split(' ');
      let [year, month, day] = datePart.split('-').map(Number);

      let timePartBeforeDot = timePart.split('.')[0];

      let [hour, minute, second] = timePartBeforeDot.split(':').map(Number);

      let date = new Date(year, month - 1, day, hour, minute, second);

      let yearCheck = date.getFullYear();
      let monthCheck = date.getMonth() + 1;
      let dayCheck = date.getDate();
      let hourCheck = date.getHours();
      let minuteCheck = date.getMinutes();
      let secondCheck = date.getSeconds();

      if (
        yearCheck === year &&
        monthCheck === month &&
        dayCheck === day &&
        hourCheck === hour &&
        minuteCheck === minute &&
        secondCheck === second
      ) {
        return null;
      } else {
        return { wrongTimestamp: true };
      }
    } else {
      return { wrongTimestamp: true };
    }
  }

  static formatNumberValidator(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    try {
      formatSpecifier(control.value);
    } catch (e) {
      return { wrongFormatNumber: true };
    }
    return null;
  }

  static parseGivenValues(item: { values: string }) {
    let { values } = item;

    return (values ?? '')
      .split('\n')
      .map(x => x.trim())
      .filter(x => x !== '');
  }

  static givenValuesValidator(item: {
    getType: () => GivenType | undefined;
    getIsMultiple: () => boolean;
  }) {
    let { getType, getIsMultiple } = item;

    return (control: AbstractControl<string>): ValidationErrors | null => {
      let type = getType();

      if (type === undefined) {
        return null;
      }

      let values = ValidationService.parseGivenValues({
        values: control.value
      });

      let message = getGivenValueValidationError({
        type: type,
        isMultiple: getIsMultiple(),
        values: values
      });

      return isUndefined(message)
        ? null
        : { wrongGivenValue: { message: message } };
    };
  }

  static numberOrEmptyValidator(control: AbstractControl<string | number>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (control.value.toString().match(MyRegex.IS_NUMBER())) {
      return null;
    } else {
      return { isNotNumber: true };
    }
  }

  static integerOrEmptyValidator(control: AbstractControl<string | number>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (control.value.toString().match(MyRegex.IS_INTEGER())) {
      return null;
    } else {
      return { isNotInteger: true };
    }
  }

  static apiUrlValidator(
    control: AbstractControl<string>
  ): ValidationErrors | null {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let url: URL;
    let value = control.value.toString().trim();

    try {
      url = new URL(value);
    } catch {
      return { apiUrlInvalid: true };
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return { apiUrlProtocolMustBeHttpsOrHttp: true };
    }

    return null;
  }

  static openAiCompatibleBaseUrlValidator(
    control: AbstractControl<string>
  ): ValidationErrors | null {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let value: string = control.value.toString().trim();
    let url: URL;

    try {
      url = new URL(value);
    } catch {
      return null;
    }

    let pathname: string = url.pathname.replace(/\/+$/, '');
    let includesChatCompletions: boolean =
      pathname.endsWith('/chat/completions');

    if (includesChatCompletions) {
      return { openAiCompatibleBaseUrlIncludesChatCompletions: true };
    }

    return null;
  }

  static zeroToThreeDigitsIntegerOrEmptyValidator(
    control: AbstractControl<string | number>
  ) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (
      control.value.toString().match(MyRegex.IS_ZERO_TO_THREE_DIGITS_INTEGER())
    ) {
      return null;
    } else {
      return { isNotZeroToThreeDigitsInteger: true };
    }
  }

  static fileNameWrongChars(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let wrongChars: string[] = [];

    let reg2 = MyRegex.CAPTURE_NOT_ALLOWED_VIEW_REF_CHARS_G();
    let r2;

    while ((r2 = reg2.exec(control.value.toString()))) {
      wrongChars.push(r2[1]);
    }

    if (wrongChars.length === 0) {
      return null;
    } else {
      return { fileNameWrongChars: true };
    }
  }

  static connectionNameWrongChars(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let wrongChars: string[] = [];

    let reg2 = MyRegex.CAPTURE_NOT_ALLOWED_CONNECTION_NAME_CHARS_G();
    let r2;

    while ((r2 = reg2.exec(control.value.toString()))) {
      wrongChars.push(r2[1]);
    }

    if (wrongChars.length === 0) {
      return null;
    } else {
      return { connectionNameWrongChars: true };
    }
  }

  static providerNameWrongChars(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let isMatch = control.value.toString().match(MyRegex.PROVIDER_ID());

    if (isMatch) {
      return null;
    } else {
      return { providerNameWrongChars: true };
    }
  }

  static envVariableNameWrongChars(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let wrongChars: string[] = [];

    let reg2 = MyRegex.CAPTURE_NOT_ALLOWED_ENV_VAR_CHARS_G();
    let r2;

    while ((r2 = reg2.exec(control.value.toString()))) {
      wrongChars.push(r2[1]);
    }

    if (wrongChars.length === 0) {
      return null;
    } else {
      return { envVariableNameWrongChars: true };
    }
  }

  static givenIdWrongChars(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let isMatch = control.value.toString().match(MyRegex.GIVEN_ID());

    if (isMatch) {
      return null;
    } else {
      return { givenIdWrongChars: true };
    }
  }

  static roleIdWrongChars(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    let isMatch = control.value.toString().match(MyRegex.ROLE_ID());

    if (isMatch) {
      return null;
    } else {
      return { roleIdWrongChars: true };
    }
  }

  static notZeroOrEmptyValidator(control: AbstractControl<string | number>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (control.value !== 0 && control.value !== '0') {
      return null;
    } else {
      return { isNotZero: true };
    }
  }

  static checkTextSize(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    return control.value.length > 0 && control.value.length <= 1048576
      ? null
      : { moreThenOneMB: true };
  }

  static gitUrlNotStartWithGitAt(control: AbstractControl<string>) {
    if (isUndefined(control.value) || control.value === '') {
      return null;
    }

    if (control.value.startsWith('git@')) {
      return null;
    } else {
      return { gitUrlNotStartWithGitAt: true };
    }
  }

  static motherduckDatabaseWrongChars(control: AbstractControl<string>) {
    let wrongChars: string[] = getMotherduckDatabaseWrongChars({
      databaseName: control.value
    });

    if (isUndefined(wrongChars) || wrongChars.length === 0) {
      return null;
    } else {
      return { motherduckDatabaseWrongChars: true };
    }
  }
}
