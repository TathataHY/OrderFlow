import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../services/i18n.service';

/**
 * Impure translation pipe: `{{ 'nav.orders' | t }}` or `{{ 'badge.left' | t:{ n: 3 } }}`.
 * Impure so it re-resolves when the language signal changes (zone CD re-runs it).
 */
@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(key: string, params?: Record<string, string | number>): string {
    // read the signal so this pipe participates in change detection correctly
    this.i18n.lang();
    return this.i18n.t(key, params);
  }
}
