import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';
import { callApi } from '../../../../core/network/call-api';
import { parseAppConfig, parseFaqs, parsePrayerTimes, parseQuranSurahs, ratingBody } from './support.models';
import { SupportRemote } from './support.remote';

/** `shared_repository.dart:34-…`: the same four reads with the same fallbacks. */
@Injectable({ providedIn: 'root' })
export class SupportRepository {
  private readonly remote = inject(SupportRemote);

  private readonly errors = {
    config: LocaleKeys.parentSettingsExtra.errLoadAppConfig,
    faqs: LocaleKeys.parentSettingsExtra.errLoadFaq,
    rating: LocaleKeys.parentSettingsExtra.errSendRating,
    prayerTimes: LocaleKeys.parentSettingsExtra.errLoadPrayerTimes,
  };

  config() {
    return callApi(this.remote.appConfig(), parseAppConfig, this.errors.config);
  }

  faqs() {
    return callApi(this.remote.faqs(), parseFaqs, this.errors.faqs);
  }

  rateApp(stars: number, comment: string) {
    return callApi(this.remote.rateApp(ratingBody(stars, comment)), () => true, this.errors.rating);
  }

  prayerTimes() {
    return callApi(this.remote.prayerTimes(), parsePrayerTimes, this.errors.prayerTimes);
  }

  quranSurahs() {
    return callApi(this.remote.quranSurahs(), parseQuranSurahs, LocaleKeys.common.error);
  }
}
