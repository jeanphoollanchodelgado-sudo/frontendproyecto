import { PenCurrencyPipe } from './pen-currency.pipe';

describe('PenCurrencyPipe', () => {
  const pipe = new PenCurrencyPipe();

  it('formats amounts as Peruvian soles', () => {
    expect(pipe.transform(280)).toContain('S/');
    expect(pipe.transform(280)).toContain('280.00');
  });

  it('returns null for missing or non-finite amounts', () => {
    expect(pipe.transform(null)).toBeNull();
    expect(pipe.transform(undefined)).toBeNull();
    expect(pipe.transform(Number.NaN)).toBeNull();
  });
});
