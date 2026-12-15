import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PageContainerComponent } from '../../shared/page-container/page-container';

@Component({
  selector: 'app-admin-section-page',
  standalone: true,
  imports: [PageContainerComponent],
  templateUrl: './admin-section-page.html',
  styleUrl: './admin-section-page.css'
})
export class AdminSectionPageComponent {
  private readonly route = inject(ActivatedRoute);

  readonly title = this.readRouteValue('title', 'Sección');
  readonly description = this.readRouteValue('description', 'Esta sección estará disponible próximamente.');

  private readRouteValue(key: string, fallback: string): string {
    const value: unknown = this.route.snapshot.data[key];
    return typeof value === 'string' ? value : fallback;
  }
}
