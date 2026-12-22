import { DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { ProductVariant } from '../../core/models/product-variant.models';

@Component({
  selector: 'app-variant-detail-panel',
  standalone: true,
  imports: [DatePipe, TagModule],
  templateUrl: './variant-detail-panel.html',
  styleUrl: './variant-detail-panel.css'
})
export class VariantDetailPanelComponent {
  @Input({ required: true }) variant!: ProductVariant;
  @Input({ required: true }) statusText = '';
  @Input({ required: true }) statusSeverity: 'success' | 'secondary' = 'secondary';
}
