import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageContainerComponent } from '../../shared/page-container/page-container';

@Component({
  selector: 'app-store-notice-page',
  standalone: true,
  imports: [PageContainerComponent, RouterLink],
  templateUrl: './store-notice-page.html',
  styleUrl: './store-notice-page.css'
})
export class StoreNoticePageComponent {
  private readonly route = inject(ActivatedRoute);

  readonly title = this.readRouteValue('title', 'Tienda');
  readonly description = this.readRouteValue('description', 'Esta sección estará disponible próximamente.');

  private readRouteValue(key: string, fallback: string): string {
    const value: unknown = this.route.snapshot.data[key];
    return typeof value === 'string' ? value : fallback;
  }
}
