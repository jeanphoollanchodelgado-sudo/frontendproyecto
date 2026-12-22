import { Component, OnInit, inject, signal } from '@angular/core';
import { Brand } from '../../core/models/brand.models';
import { BrandApiService } from '../../core/services/brand-api.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { PageContainerComponent } from '../../shared/page-container/page-container';

@Component({
  selector: 'app-brand-catalog-page',
  standalone: true,
  imports: [PageContainerComponent],
  templateUrl: './brand-catalog-page.html',
  styleUrl: './brand-catalog-page.css'
})
export class BrandCatalogPageComponent implements OnInit {
  private readonly brandApi = inject(BrandApiService);

  readonly brands = signal<Brand[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    void this.loadBrands();
  }

  async loadBrands(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      this.brands.set(await this.brandApi.getBrands());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar las marcas.'));
    } finally {
      this.loading.set(false);
    }
  }

  brandInitials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      return 'BR';
    }
    return words.length > 1
      ? `${words[0][0]}${words[1][0]}`.toLocaleUpperCase()
      : words[0].slice(0, 2).toLocaleUpperCase();
  }

  hideBrokenLogo(event: Event): void {
    const image = event.currentTarget;
    if (image instanceof HTMLImageElement) {
      image.hidden = true;
    }
  }
}
