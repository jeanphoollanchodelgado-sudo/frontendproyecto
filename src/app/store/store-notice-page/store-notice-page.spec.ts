import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { StoreNoticePageComponent } from './store-notice-page';

describe('StoreNoticePageComponent', () => {
  it('uses route copy when present and defaults when data is missing', async () => {
    const route: { snapshot: { data: Record<string, unknown> } } = {
      snapshot: { data: { title: 'Avisos', description: 'Información.' } }
    };
    await TestBed.configureTestingModule({
      providers: [{
        provide: ActivatedRoute,
        useValue: route
      }]
    });
    const configured = TestBed.runInInjectionContext(() => new StoreNoticePageComponent());
    expect(configured.title).toBe('Avisos');
    expect(configured.description).toBe('Información.');

    route.snapshot.data = {};
    const fallback = TestBed.runInInjectionContext(() => new StoreNoticePageComponent());
    expect(fallback.title).toBe('Tienda');
    expect(fallback.description).toBe('Esta sección estará disponible próximamente.');
  });
});
