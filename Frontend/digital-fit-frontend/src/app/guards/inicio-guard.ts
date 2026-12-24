import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth-service';

/** Sin cuenta se va al acceso (con su entrada). Sin `returnUrl`: tras entrar toca el destino habitual. */
export const inicioGuard: CanActivateFn = () => {
  const router = inject(Router);

  return inject(AuthService)
    .me()
    .pipe(
      map(() => true),
      catchError(() => of(router.parseUrl('/login'))),
    );
};
