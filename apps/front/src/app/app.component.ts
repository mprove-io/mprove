import {
  Component,
  DOCUMENT,
  inject,
  type OnInit,
  Renderer2
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  PRIMARY_OUTLET,
  Router,
  RouterModule
} from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import {
  PATH_COMPLETE_REGISTRATION,
  PATH_FORGOT_PASSWORD,
  PATH_LOGIN,
  PATH_REGISTER,
  PATH_UPDATE_PASSWORD
} from '#common/constants/top';
import { LoadingSpinnerComponent } from './modules/shared/loading-spinner/loading-spinner.component';
import { AuthService } from './services/auth.service';
import { SpinnerService } from './services/spinner.service';

const passwordManagerPaths: string[] = [
  PATH_LOGIN,
  PATH_REGISTER,
  PATH_COMPLETE_REGISTRATION,
  PATH_FORGOT_PASSWORD,
  PATH_UPDATE_PASSWORD
];

@Component({
  selector: 'm-root',
  templateUrl: './app.component.html',
  imports: [LoadingSpinnerComponent, RouterModule],
  standalone: true
})
export class AppComponent implements OnInit {
  constructor(
    private authService: AuthService,
    protected readonly spinnerService: SpinnerService
  ) {
    let document: Document = inject(DOCUMENT);

    let renderer: Renderer2 = inject(Renderer2);

    let router: Router = inject(Router);

    // The body attribute also covers inputs rendered in dialogs and overlays.
    router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        map(event => event.urlAfterRedirects),
        startWith(router.url),
        takeUntilDestroyed()
      )
      .subscribe(url => {
        let path: string =
          router.parseUrl(url).root.children[PRIMARY_OUTLET]?.segments[0]
            ?.path ?? '';

        if (passwordManagerPaths.includes(path)) {
          renderer.removeAttribute(document.body, 'data-1p-ignore');
        } else {
          renderer.setAttribute(document.body, 'data-1p-ignore', '');
        }
      });
  }

  ngOnInit() {
    setTimeout(() => {
      this.authService.runCheck();
    }, 0); // setTimeout is for runCheck's this.location.path to have '/'
  }
}
