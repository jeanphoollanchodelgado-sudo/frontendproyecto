import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-store-footer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './store-footer.html',
  styleUrl: './store-footer.css'
})
export class StoreFooterComponent {
  readonly year = new Date().getFullYear();
}
