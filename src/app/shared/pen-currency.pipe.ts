import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'penCurrency',
  standalone: true
})
export class PenCurrencyPipe implements PipeTransform {
  private readonly formatter = new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  transform(value: number | null | undefined): string | null {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return null;
    }
    return this.formatter.format(value);
  }
}
