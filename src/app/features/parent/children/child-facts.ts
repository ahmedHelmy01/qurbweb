import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ChildDream } from '../../shared/dream/dream.models';
import { ParentChild } from '../data/parent.models';
import { dreamLine, genderLabel } from './child-labels';

/**
 * The facts row under a child. The two counts come from `GET /children`, the birth
 * date and gender from `GET /children/{id}` and the dream from
 * `GET /children/{id}/dream` — so a line appears only when its endpoint answered,
 * and the row never fills a gap with a guess.
 */
@Component({
  selector: 'q-child-facts',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl class="facts">
      <dt>{{ LocaleKeys.parentDashboard.pointsLabel | q: { points: child().pointsBalance } }}</dt>
      @if (child().streakDays > 0) {
        <dt>{{ LocaleKeys.parentHifz.streak | q: { days: child().streakDays } }}</dt>
      }
      @if (record()) {
        @if (birthDate()) {
          <dt>{{ LocaleKeys.parentChildCard.birthDate | q }}</dt>
          <dd>{{ birthDate() }}</dd>
        }
        @if (gender()) {
          <dt>{{ LocaleKeys.parentChildCard.genderLabel | q }}</dt>
          <dd>{{ gender() }}</dd>
        }
      } @else {
        <dd class="quiet">{{ LocaleKeys.parentChildCard.detailsPending | q }}</dd>
      }
      @if (dreamText()) {
        <dt>{{ LocaleKeys.childApp.dreamDefaultTitle | q }}</dt>
        <dd>{{ dreamText() }}</dd>
      }
    </dl>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .facts {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: var(--q-space-2) var(--q-space-4);
        margin: 0;
        padding-block-start: var(--q-space-2);
        border-block-start: 1px dashed var(--q-border);
      }
      .facts dt {
        font-size: 10px;
        font-weight: 700;
        color: var(--q-text-hint);
      }
      .facts dd {
        margin: 0;
        font-size: var(--q-size-xs);
        font-weight: 800;
        color: var(--q-text);
      }
      .quiet {
        margin: 0;
        font-size: var(--q-size-xs);
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QChildFacts {
  protected readonly LocaleKeys = LocaleKeys;

  readonly child = input.required<ParentChild>();
  readonly record = input<ParentChild | null>(null);
  readonly dream = input<ChildDream | null>(null);

  private readonly i18n = inject(I18nService);

  /** `GET /children/{id}` is the only call that carries the birth date and gender. */
  protected readonly birthDate = computed(() => this.record()?.birthDate ?? null);

  protected readonly gender = computed(() => {
    const value = this.record()?.gender;
    return value ? genderLabel(this.i18n, value) : null;
  });

  protected readonly dreamText = computed(() => dreamLine(this.dream()));
}
