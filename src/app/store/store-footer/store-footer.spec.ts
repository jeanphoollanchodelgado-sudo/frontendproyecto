import { StoreFooterComponent } from './store-footer';

describe('StoreFooterComponent', () => {
  it('exposes the current calendar year', () => {
    expect(new StoreFooterComponent().year).toBe(new Date().getFullYear());
  });
});
