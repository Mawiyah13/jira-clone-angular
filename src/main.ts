import { enableProdMode, ErrorHandler, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withFetch, withInterceptorsFromDi } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { AkitaNgRouterStoreModule } from '@datorama/akita-ng-router-store';
import { AkitaNgDevtools } from '@datorama/akita-ngdevtools';
import { provideQuillConfig } from 'ngx-quill/config';
import { provideNzIcons } from 'ng-zorro-antd/icon';

import { environment } from './environments/environment';
import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';
import { GlobalErrorHandler } from './app/core/services/global-error-handler';

if (environment.production) {
  enableProdMode();
}

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(appRoutes),
    provideAnimationsAsync(),
    provideHttpClient(withFetch(), withInterceptorsFromDi()),
    provideQuillConfig({}),
    provideNzIcons([]),
    importProvidersFrom(
      environment.production ? [] : AkitaNgDevtools,
      AkitaNgRouterStoreModule
    ),
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler
    }
  ]
}).catch((err) => console.error(err));
