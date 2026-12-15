import { Pipe, type PipeTransform } from '@angular/core';
import { EMPTY_SPACE_NAME } from '#common/constants/top-front';
import { getEditSpace } from '#front/app/functions/space/get-edit-space';

@Pipe({ standalone: false, name: 'catalogSpaceTitle' })
export class CatalogSpaceTitlePipe implements PipeTransform {
  transform(item: { space?: string; spaceFullTitle: string }): string {
    let { space, spaceFullTitle } = item;

    let editSpace: string = getEditSpace({ space: space });

    let title: string = editSpace === EMPTY_SPACE_NAME ? '' : spaceFullTitle;

    return title;
  }
}
