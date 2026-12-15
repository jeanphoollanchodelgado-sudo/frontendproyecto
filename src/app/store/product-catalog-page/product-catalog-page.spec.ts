import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProductApiService } from '../../core/services/product-api.service';
import { Product, ProductSearchRequest } from '../../core/models/product.models';
import { ProductCatalogPageComponent } from './product-catalog-page';

const products: Product[] = [
  {
    idProduct: 'shoe-1',
    name: 'Bota urbana',
    description: 'Calzado para uso diario',
    purchasePrice: 40,
    salePrice: 70,
    imageUrl: null,
    status: 'ACTIVE',
    idBrand: 'brand-1',
    brandName: 'Marca urbana',
    idCategory: 'category-1',
    categoryName: 'Botas'
  },
  {
    idProduct: 'shoe-2',
    name: 'Sandalia clásica',
    description: 'Diseño ligero',
    purchasePrice: 25,
    salePrice: 45,
    imageUrl: null,
    status: 'ACTIVE'
  }
];

describe('ProductCatalogPageComponent', () => {
  let fixture: ComponentFixture<ProductCatalogPageComponent>;
  let searchRequests: ProductSearchRequest[];

  beforeEach(async () => {
    searchRequests = [];
    const productApiStub: Pick<ProductApiService, 'searchCatalog'> = {
      searchCatalog: async (request = {}) => {
        searchRequests.push(request);
        const search = request.name?.trim().toLocaleLowerCase() ?? '';
        const matchingProducts = products.filter((product) =>
          `${product.name} ${product.description ?? ''}`.toLocaleLowerCase().includes(search)
        );
        const page = request.page ?? 0;
        const size = request.size ?? 20;
        return {
          items: matchingProducts.slice(page * size, (page + 1) * size),
          page,
          size,
          totalElements: matchingProducts.length,
          totalPages: Math.ceil(matchingProducts.length / size)
        };
      }
    };
    await TestBed.configureTestingModule({
      imports: [ProductCatalogPageComponent],
      providers: [
        provideRouter([]),
        { provide: ProductApiService, useValue: productApiStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCatalogPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders products returned by the API service', () => {
    expect(fixture.nativeElement.querySelectorAll('.product-card')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('.product-card-meta')?.textContent).toContain('Marca urbana');
    expect(fixture.nativeElement.querySelector('.product-card')?.textContent).toContain('S/');
    const detailLink = fixture.nativeElement.querySelector('.product-details-button') as HTMLAnchorElement;
    expect(detailLink.textContent).toContain('Elegir');
    expect(detailLink.textContent).not.toContain('Elegir talla');
    expect(detailLink.querySelector('.pi-arrow-right')).not.toBeNull();
    expect(detailLink.getAttribute('href')).toBe('/productos/shoe-1');
    expect(fixture.nativeElement.querySelector('p-dialog')).toBeNull();
  });

  it('uses the shoe photo as a full-width catalog hero background', () => {
    const hero = fixture.nativeElement.querySelector('.catalog-hero') as HTMLElement;
    const backgroundImage = hero.querySelector('.catalog-hero-background') as HTMLImageElement;

    expect(backgroundImage.getAttribute('src')).toBe('/54325601-5c2f-4ddf-8add-6152d0608cca.webp');
    expect(hero.textContent).toContain('Encuentra tu próximo par.');
    expect(hero.textContent).toContain('Explora los productos disponibles en nuestra tienda.');
  });

  it('sends the catalog search to the backend and renders matching results', async () => {
    const searchInput = fixture.nativeElement.querySelector('.catalog-search input') as HTMLInputElement;
    searchInput.value = 'bota';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 300));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(searchRequests[searchRequests.length - 1]).toEqual({
      name: 'bota',
      page: 0,
      size: 20
    });
    expect(fixture.nativeElement.querySelectorAll('.product-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.product-card h3')?.textContent).toContain('Bota urbana');
  });
});
