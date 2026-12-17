import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { AdminSectionPageComponent } from './admin-section-page';

describe('AdminSectionPageComponent', () => {
  it('uses configured route copy and provides defaults for missing values', async () => {
    const route: { snapshot: { data: Record<string, unknown> } } = {
      snapshot: { data: { title: 'Pedidos', description: 'Gestiona pedidos.' } }
    };
    await TestBed.configureTestingModule({
      providers: [{
        provide: ActivatedRoute,
        useValue: route
      }]
    });
    const configured = TestBed.runInInjectionContext(() => new AdminSectionPageComponent());
    expect(configured.title).toBe('Pedidos');
    expect(configured.description).toBe('Gestiona pedidos.');

    route.snapshot.data = { title: 12 };
    const fallback = TestBed.runInInjectionContext(() => new AdminSectionPageComponent());
    expect(fallback.title).toBe('Sección');
    expect(fallback.description).toBe('Esta sección estará disponible próximamente.');
  });
});
