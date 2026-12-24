import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { AuthService } from '../services/auth-service';
import { inicioGuard } from './inicio-guard';

describe('inicioGuard', () => {
  const me = vi.fn();
  const ejecutar = () =>
    firstValueFrom(
      TestBed.runInInjectionContext(() =>
        inicioGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      ) as Observable<boolean | UrlTree>,
    );

  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: { me } }] }),
  );

  it('deja pasar con sesión', async () => {
    me.mockReturnValue(of({ username: 'ana' }));
    expect(await ejecutar()).toBe(true);
  });

  it('sin sesión lleva al acceso', async () => {
    me.mockReturnValue(throwError(() => new Error('401')));
    expect(TestBed.inject(Router).serializeUrl((await ejecutar()) as UrlTree)).toBe('/login');
  });
});
