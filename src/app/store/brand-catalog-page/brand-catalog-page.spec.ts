import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Brand } from '../../core/models/brand.models';
import { BrandApiService } from '../../core/services/brand-api.service';
import { BrandCatalogPageComponent } from './brand-catalog-page';

const brands: Brand[] = [
  {
    idBrand: 'brand-adidas',
    name: 'Adidas',
    description: 'Calzado deportivo',
    logoUrl: 'https://example.test/adidas.svg',
    status: 'ACTIVE',
    createdAt: null,
    updatedAt: null
  },
  {
    idBrand: 'brand-paso',
    name: 'Paso Urbano',
    description: null,
    logoUrl: null,
    status: 'ACTIVE',
    createdAt: null,
    updatedAt: null
  }
];

describe('BrandCatalogPageComponent', () => {
  let fixture: ComponentFixture<BrandCatalogPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrandCatalogPageComponent],
      providers: [{
        provide: BrandApiService,
        useValue: { getBrands: vi.fn().mockResolvedValue(brands) }
      }]
    }).compileComponents();

    fixture = TestBed.createComponent(BrandCatalogPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders the saved logo and displays initials when a logo is not configured', () => {
    const cards = fixture.nativeElement.querySelectorAll('.brand-card');
    expect(cards).toHaveLength(2);
    expect(cards[0].querySelector('.brand-logo img')?.getAttribute('src'))
      .toBe('https://example.test/adidas.svg');
    expect(cards[0].querySelector('.brand-logo span')?.textContent).toBe('AD');
    expect(cards[1].querySelector('.brand-logo img')).toBeNull();
    expect(cards[1].querySelector('.brand-logo span')?.textContent).toBe('PU');
  });
});
