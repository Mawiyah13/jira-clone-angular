import { enableProdMode, ErrorHandler, Injectable, importProvidersFrom } from '@angular/core';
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

@Injectable()
class AppErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    console.error('[AppError]', error);
  }
}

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
      useClass: AppErrorHandler
    }
  ]
}).catch((err) => console.error(err));
