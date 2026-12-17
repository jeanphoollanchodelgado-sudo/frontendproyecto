import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Category } from '../../core/models/category.models';
import { Product } from '../../core/models/product.models';
import { CategoryApiService } from '../../core/services/category-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { HomePageComponent } from './home-page';
import { vi } from 'vitest';

const categories: Category[] = [
  {
    idCategory: 'category-1',
    name: 'Running',
    description: null,
    status: 'ACTIVE',
    createdAt: null,
    updatedAt: null
  }
];

const products: Product[] = [
  {
    idProduct: 'product-1',
    name: 'Runner shoe',
    description: null,
    salePrice: 70,
    imageUrl: null,
    status: 'ACTIVE',
    idCategory: 'category-1',
    brandName: 'North'
  },
  {
    idProduct: 'product-2',
    name: 'Boot',
    description: null,
    salePrice: 90,
    imageUrl: null,
    status: 'ACTIVE',
    parentCategory: { idCategory: 'category-2', name: 'Boots' },
    parentBrand: { idBrand: 'brand-2', name: 'South' }
  }
];

describe('HomePageComponent', () => {
  let fixture: ComponentFixture<HomePageComponent>;
  let component: HomePageComponent;
  let getCategories: ReturnType<typeof vi.fn>;
  let getProducts: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getCategories = vi.fn().mockResolvedValue(categories);
    getProducts = vi.fn().mockResolvedValue(products);
    await TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [
        { provide: CategoryApiService, useValue: { getCategories } },
        { provide: ProductApiService, useValue: { getProducts } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(HomePageComponent);
    component = fixture.componentInstance;
  });

  it('loads categories and products and filters by category and search text', async () => {
    await Promise.all([component.loadCategories(), component.loadProducts()]);

    expect(component.categories()).toEqual(categories);
    expect(component.products()).toEqual(products);
    expect(component.categoriesLoading()).toBe(false);
    expect(component.productsLoading()).toBe(false);
    expect(component.filteredProducts()).toHaveLength(2);

    component.selectCategory('category-2');
    component.updateSearch({ target: { value: 'south' } } as unknown as Event);
    expect(component.filteredProducts().map((product) => product.idProduct)).toEqual(['product-2']);

    component.updateSearch({ target: { value: 'north' } } as unknown as Event);
    expect(component.filteredProducts()).toEqual([]);
    component.selectCategory('');
    expect(component.filteredProducts()).toHaveLength(1);
  });

  it('reports load failures and supports retry', async () => {
    getCategories.mockRejectedValueOnce(new Error('categories unavailable'));
    getProducts.mockRejectedValueOnce(new Error('products unavailable'));

    await Promise.all([component.loadCategories(), component.loadProducts()]);

    expect(component.categoriesError()).toContain('categories unavailable');
    expect(component.productsError()).toContain('products unavailable');
    expect(component.categoriesLoading()).toBe(false);
    expect(component.productsLoading()).toBe(false);

    await component.loadProducts();
    expect(component.products()).toEqual(products);
    expect(component.productsError()).toBeNull();
  });

  it('cycles category styles and provides safe image handling', () => {
    expect(component.categoryTone(0)).toBe('rose');
    expect(component.categoryTone(4)).toBe('rose');
    expect(component.categoryIcon(1)).toBe('pi pi-user');
    expect(component.imageSource(null)).toBe('/shoe-hero.svg');

    const image = document.createElement('img');
    component.replaceBrokenImage({ currentTarget: image } as unknown as Event);
    expect(image.src).toContain('/shoe-hero.svg');
  });
});
