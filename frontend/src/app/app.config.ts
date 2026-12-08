import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';


import {
  SocialAuthServiceConfig,
  GoogleLoginProvider
} from '@abacritt/angularx-social-login';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withFetch(),
    withInterceptors([authInterceptor])
  
  ),
    {
      provide: 'SocialAuthServiceConfig',  
      useValue: {
        autoLogin: false,
        providers: [
          {
            id: GoogleLoginProvider.PROVIDER_ID,
            provider: new GoogleLoginProvider('100019381314-9746ife24atijbq0c9kvd6mf9qdlk32m.apps.googleusercontent.com')
          }
        ],
        onError: (err) => {
          console.error('Error en Social Auth:', err);
        }
      } as SocialAuthServiceConfig
    }
  ]
};