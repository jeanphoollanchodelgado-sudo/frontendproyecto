import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CheckoutRequest, CheckoutSummary } from '../../core/models/order.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { CartSessionService } from '../../core/services/cart-session.service';
import { OrderApiService } from '../../core/services/order-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [
    PenCurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './checkout-page.html',
  styleUrl: './checkout-page.css'
})
export class CheckoutPageComponent implements OnInit {
  private readonly orderApi = inject(OrderApiService);
  private readonly cartSession = inject(CartSessionService);
  private readonly router = inject(Router);

  readonly summary = signal<CheckoutSummary | null>(null);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)]
    }),
    surName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)]
    }),
    documentType: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(20)] }),
    documentNumber: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(20)] }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(30)]
    }),
    deliveryType: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(50)]
    }),
    deliveryAddress: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)]
    }),
    deliveryReference: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(255)]
    })
  });

  ngOnInit(): void {
    void this.loadSummary();
  }

  async loadSummary(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      const summary = await this.orderApi.getCheckoutSummary();
      this.summary.set(summary);
      this.form.patchValue({
        firstName: summary.firstName ?? '',
        surName: summary.surName ?? '',
        documentType: summary.documentType ?? '',
        documentNumber: summary.documentNumber ?? '',
        phone: summary.phone ?? '',
        deliveryAddress: summary.address ?? ''
      });
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudo preparar el checkout.'));
    } finally {
      this.loading.set(false);
    }
  }

  documentPairInvalid(): boolean {
    const values = this.form.getRawValue();
    return Boolean(values.documentType.trim()) !== Boolean(values.documentNumber.trim());
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.errorMessage.set(null);
    this.form.markAllAsTouched();
    const summary = this.summary();
    if (
      this.form.invalid
      || this.documentPairInvalid()
      || !summary
      || summary.details.length === 0
      || this.submitting()
    ) {
      return;
    }

    this.submitting.set(true);
    try {
      const values = this.form.getRawValue();
      const request: CheckoutRequest = {
        firstName: values.firstName.trim(),
        surName: values.surName.trim(),
        documentType: values.documentType.trim() || null,
        documentNumber: values.documentNumber.trim() || null,
        phone: values.phone.trim(),
        deliveryType: values.deliveryType.trim(),
        deliveryAddress: values.deliveryAddress.trim(),
        deliveryReference: values.deliveryReference.trim() || null
      };
      const order = await this.orderApi.createMyOrder(request);
      this.cartSession.reset();
      await this.router.navigate(['/pedido-confirmado', order.idOrder], {
        replaceUrl: true
      });
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(
        error,
        'No se pudo crear el pedido. Revisa el stock e intenta nuevamente.'
      ));
    } finally {
      this.submitting.set(false);
    }
  }
}
