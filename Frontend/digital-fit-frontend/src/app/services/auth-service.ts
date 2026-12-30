import { Reto, resolverReto } from './captcha';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, from, switchMap, tap, throwError } from 'rxjs';
import { UsuarioSesion } from '../models/entrenamiento';
import { I18nService } from '../i18n/i18n.service';

/** Cuerpo de `POST /api/auth/registro`. */
export interface RegistroUsuario {
  username: string;
  email: string;
  password: string;
  aceptaTerminos: boolean;
  turnstile?: string;
  codigo?: string;
  solicitud?: string;
}

export type MotivoCodigo = 'REGISTRO' | 'RECUPERAR';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly i18n = inject(I18nService);
  private apiUrl = '/api/auth';

  private usuarioSubject = new BehaviorSubject<UsuarioSesion | null>(null);
  usuario$ = this.usuarioSubject.asObservable();

  login(username: string, password: string, turnstile = ''): Observable<string> {
    const body = new URLSearchParams();
    body.set('username', username);
    body.set('password', password);
    if (turnstile) body.set('turnstile', turnstile);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded',
    });

    return this.http.post(`${this.apiUrl}/login`, body.toString(), {
      headers,
      withCredentials: true,
      responseType: 'text',
    });
  }

  /** Reto anti-robots y lo que el servidor tiene activado (captcha visible, códigos por correo). */
  opciones(): Observable<Reto> {
    return this.http.get<Reto>(`${this.apiUrl}/reto`, { withCredentials: true });
  }

  pedirCodigo(
    email: string,
    motivo: MotivoCodigo,
    turnstile = '',
  ): Observable<{ solicitud: string }> {
    return this.opciones().pipe(
      switchMap((reto) => from(resolverReto(reto))),
      switchMap((captcha) =>
        this.http.post<{ solicitud: string }>(
          `${this.apiUrl}/codigo`,
          { email, motivo, captcha, idioma: this.i18n.idiomaActual(), turnstile },
          { withCredentials: true },
        ),
      ),
    );
  }

  restablecer(
    email: string,
    codigo: string,
    password: string,
    solicitud = '',
    turnstile = '',
  ): Observable<unknown> {
    return this.opciones().pipe(
      switchMap((reto) => from(resolverReto(reto))),
      switchMap((captcha) =>
        this.http.post(
          `${this.apiUrl}/restablecer`,
          { email, codigo, password, solicitud, captcha, turnstile },
          { withCredentials: true },
        ),
      ),
    );
  }

  registrar(usuario: RegistroUsuario): Observable<string> {
    return this.opciones().pipe(
      switchMap((reto) => from(resolverReto(reto))),
      switchMap((captcha) =>
        this.http.post(
          `${this.apiUrl}/registro`,
          { ...usuario, captcha },
          { withCredentials: true, responseType: 'text' },
        ),
      ),
    );
  }

  aceptarTerminos(): Observable<unknown> {
    return this.http.post('/api/auth/terminos', {}, { withCredentials: true });
  }

  me(): Observable<UsuarioSesion> {
    // Al prerenderizar en el build no hay backend ni cookie: se pinta como visitante anónimo.
    if (!isPlatformBrowser(this.platformId)) {
      return throwError(() => new Error('Sin sesión al prerenderizar'));
    }
    return this.http
      .get<UsuarioSesion>(`${this.apiUrl}/me`, {
        withCredentials: true,
      })
      .pipe(tap((usuario) => this.usuarioSubject.next(usuario)));
  }

  actualizarPerfil(perfil: { nombreVisible: string; avatar: string }): Observable<unknown> {
    return this.http.put('/api/cuenta/perfil', perfil, { withCredentials: true });
  }

  cambiarPassword(actual: string, nueva: string): Observable<unknown> {
    return this.http.put('/api/cuenta/password', { actual, nueva }, { withCredentials: true });
  }

  borrarCuenta(password: string): Observable<unknown> {
    return this.http
      .delete('/api/cuenta', { body: { password }, withCredentials: true })
      .pipe(tap(() => this.usuarioSubject.next(null)));
  }

  logout(): Observable<string> {
    return this.http
      .post(
        `${this.apiUrl}/logout`,
        {},
        {
          withCredentials: true,
          responseType: 'text',
        },
      )
      .pipe(tap(() => this.usuarioSubject.next(null)));
  }
}
