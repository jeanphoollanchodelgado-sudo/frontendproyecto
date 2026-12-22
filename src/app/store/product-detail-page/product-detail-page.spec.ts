import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Product } from '../../core/models/product.models';
import { ProductVariant } from '../../core/models/product-variant.models';
import { ProductApiService } from '../../core/services/product-api.service';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { ProductDetailPageComponent } from './product-detail-page';
import { vi } from 'vitest';

const product: Product = {
  idProduct: 'product-1',
  name: 'Runner',
  description: null,
  salePrice: 70,
  imageUrl: null,
  status: 'ACTIVE'
};

const variants: ProductVariant[] = [
  {
    idProductVariant: 'variant-1',
    idProduct: 'product-1',
    productName: 'Runner',
    size: 38,
    color: 'Black',
    barcode: null,
    stock: 3,
    status: 'ACTIVE',
    createdAt: null,
    updatedAt: null
  },
  {
    idProductVariant: 'variant-2',
    idProduct: 'product-2',
    productName: 'Boot',
    size: 40,
    color: 'Brown',
    barcode: null,
    stock: 2,
    status: 'ACTIVE',
    createdAt: null,
    updatedAt: null
  }
];

describe('ProductDetailPageComponent', () => {
  let fixture: ComponentFixture<ProductDetailPageComponent>;
  let component: ProductDetailPageComponent;
  let idFromRoute: ReturnType<typeof vi.fn>;
  let getProductById: ReturnType<typeof vi.fn>;
  let getVariants: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    idFromRoute = vi.fn().mockReturnValue('product-1');
    getProductById = vi.fn().mockResolvedValue(product);
    getVariants = vi.fn().mockResolvedValue(variants);
    await TestBed.configureTestingModule({
      imports: [ProductDetailPageComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {},
              paramMap: { get: idFromRoute }
            }
          }
        },
        { provide: ProductApiService, useValue: { getProductById } },
        { provide: ProductVariantApiService, useValue: { getVariants } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ProductDetailPageComponent);
    component = fixture.componentInstance;
  });

  it('loads the selected product and only its variants', async () => {
    await Promise.all([component.loadProduct('product-1'), component.loadVariants('product-1')]);

    expect(getProductById).toHaveBeenCalledWith('product-1');
    expect(component.product()).toEqual(product);
    expect(component.variants()).toEqual([variants[0]]);
    expect(component.loading()).toBe(false);
    expect(component.variantsLoading()).toBe(false);
  });

  it('sets an error when the route has no product identifier', () => {
    idFromRoute.mockReturnValue(null);

    component.ngOnInit();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toContain('identificador');
    expect(getProductById).not.toHaveBeenCalled();
    expect(getVariants).not.toHaveBeenCalled();
  });

  it('handles product and variant errors and retries by route id', async () => {
    getProductById.mockRejectedValueOnce(new Error('product missing'));
    getVariants.mockRejectedValueOnce(new Error('variants unavailable'));
    await Promise.all([component.loadProduct('product-1'), component.loadVariants('product-1')]);

    expect(component.errorMessage()).toContain('product missing');
    expect(component.variantsError()).toContain('variants unavailable');
    expect(component.loading()).toBe(false);
    expect(component.variantsLoading()).toBe(false);

    await component.loadProduct('product-1');
    await component.loadVariants('product-1');
    expect(component.product()).toEqual(product);
    expect(component.variants()).toEqual([variants[0]]);
  });

  it('maps status and image values safely', () => {
    expect(component.backUrl).toBe('/catalogo');
    expect(component.backLabel).toBe('Volver al catálogo');
    expect(component.statusLabel('ACTIVE')).toBe('Disponible');
    expect(component.statusSeverity('active')).toBe('success');
    expect(component.statusLabel('INACTIVE')).toBe('INACTIVE');
    expect(component.statusSeverity('INACTIVE')).toBe('secondary');
    expect(component.statusLabel(null)).toBe('Estado no informado');
    expect(component.imageSource(null)).toBe('/shoe-hero.svg');
  });
});
