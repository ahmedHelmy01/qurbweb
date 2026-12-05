import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../../core/i18n/locale-keys';
import { ApiResult } from '../../../../core/network/api-result';
import { resolveMessage } from '../../../../core/network/error-mapper';
import { EMPTY_CONFIG, FaqItem, RatingHint, SupportConfig, ratingHint } from './support.models';
import { SupportRepository } from './support.repository';

/**
 * The support page's state: the public config and the FAQ read together, plus the
 * star rating the dialog owns (`rate_app_dialog.dart`). A rating only travels one
 * way, so a send reports whether the server took it and nothing more.
 */
@Injectable({ providedIn: 'root' })
export class SupportStore {
  private readonly repository = inject(SupportRepository);
  private readonly i18n = inject(I18nService);

  readonly config = signal<SupportConfig>(EMPTY_CONFIG);
  readonly faqs = signal<readonly FaqItem[]>([]);
  readonly loading = signal(false);
  readonly stars = signal(0);
  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  /** Which hint the dialog prints: nothing picked, a low score, or a happy one. */
  readonly hint = computed<RatingHint>(() => ratingHint(this.stars()));
  readonly hasFaqs = computed(() => this.faqs().length > 0);

  private loaded: Promise<void> | null = null;

  /**
   * One read per visit, kept like the app's cached provider; `force` is what the
   * refresh gesture (here the header button) does — invalidate and read again.
   */
  load(force = false): Promise<void> {
    if (!force && this.loaded) return this.loaded;
    this.loaded = this.fetch();
    return this.loaded;
  }

  private async fetch(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const [config, faqs] = await Promise.all([this.repository.config(), this.repository.faqs()]);
    if (config.ok) this.config.set(config.data);
    if (faqs.ok) this.faqs.set(faqs.data);
    this.reportFailure(config, faqs);
    this.loading.set(false);
  }

  /** Whichever read broke names itself; both working leaves the banner clear. */
  private reportFailure(config: ApiResult<SupportConfig>, faqs: ApiResult<FaqItem[]>): void {
    if (!config.ok) {
      this.fail(config.error.message, LocaleKeys.parentSettingsExtra.errLoadAppConfig);
      return;
    }
    if (!faqs.ok) {
      this.fail(faqs.error.message, LocaleKeys.parentSupport.faqError);
      return;
    }
    this.error.set(null);
  }

  /** `rateApp(stars: …, comment: …)`: the comment only travels when it is not blank. */
  async sendRating(comment: string): Promise<boolean> {
    const stars = this.stars();
    if (stars === 0) return false;
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    const result = await this.repository.rateApp(stars, comment.trim());
    this.busy.set(false);
    if (!result.ok) {
      this.fail(result.error.message, LocaleKeys.parentSettingsExtra.errSendRating);
      return false;
    }
    this.notice.set(this.i18n.t(LocaleKeys.parentSettingsExtra.rateThanksSnack));
    this.stars.set(0);
    return true;
  }

  private fail(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}
