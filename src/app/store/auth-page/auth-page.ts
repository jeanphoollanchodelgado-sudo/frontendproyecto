
import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';

import { KeycloakService } from '../../core/services/keycloak.service';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { environment } from '../../../environments/environment';

interface IdentityProfile {
  idUser: string;
  username: string | null;
  email: string | null;
  firstName: string | null;
  surName: string | null;
  role: string;
  customerProfile: boolean;
}

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [
    ButtonModule,
    PageContainerComponent
  ],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.css'
})
export class AuthPageComponent implements OnInit {

  private readonly keycloak = inject(KeycloakService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  readonly profile = signal<IdentityProfile | null>(null);
  readonly profileLoading = signal(false);
  readonly profileError = signal<string | null>(null);

  get authenticated(): boolean {
    return this.keycloak.authenticated;
  }

  get email(): string | undefined {
    return this.keycloak.getEmail();
  }

  get username(): string | undefined {
    return this.keycloak.getUsername();
  }

  get role(): string {
    if (this.keycloak.hasRole('ADMIN')) {
      return 'ADMIN';
    }

    if (this.keycloak.hasRole('CLIENTE')) {
      return 'CLIENTE';
    }

    return 'SIN ROL';
  }

  ngOnInit(): void {
    if (this.keycloak.authenticated) {
      void this.loadProfile();
      void this.navigateAfterAuthentication();
    }
  }

  login(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    const redirectUri = returnUrl
      && returnUrl.startsWith('/')
      && !returnUrl.startsWith('//')
      ? window.location.origin + returnUrl
      : window.location.origin + '/login';

    void this.keycloak.login(redirectUri);
  }

  register(): void {
    void this.keycloak.register();
  }

  logout(): void {
    void this.keycloak.logout();
  }

  private async navigateAfterAuthentication(): Promise<void> {

    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const currentUrl = this.router.url;

    if (currentUrl === '/mi-cuenta' || currentUrl.startsWith('/mi-cuenta?')) {
      return;
    }

    if (
      this.keycloak.hasRole('CLIENTE')
      && returnUrl?.startsWith('/')
      && !returnUrl.startsWith('//')
      && !returnUrl.startsWith('/admin')
      && !returnUrl.startsWith('/login')
    ) {
      await this.router.navigateByUrl(returnUrl);
      return;
    }

    if (this.keycloak.hasRole('ADMIN')) {
      await this.router.navigateByUrl('/admin/dashboard');
      return;
    }

    if (this.keycloak.hasRole('CLIENTE')) {
      await this.router.navigateByUrl('/catalogo');
    }
  }

  private async loadProfile(): Promise<void> {
    this.profileLoading.set(true);
    this.profileError.set(null);
    try {
      const profile = await firstValueFrom(
        this.http.get<IdentityProfile>(`${environment.apiUrl}/api/auth/me`)
      );
      this.profile.set(profile);
    } catch (error: unknown) {
      this.profileError.set(
        error instanceof Error ? error.message : 'No se pudo consultar tu perfil.'
      );
    } finally {
      this.profileLoading.set(false);
    }
  }
}
