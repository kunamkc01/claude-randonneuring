// frontend/src/app/pipes/filter.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filter'
})
export class FilterPipe implements PipeTransform {
  transform(items: any[], value: any, field: string): any[] {
    if (!items || !value || !field) {
      return items;
    }
    return items.filter(item => item[field] === value);
  }
}
