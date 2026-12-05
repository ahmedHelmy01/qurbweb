import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ChipOption, QChipSelect } from '../../../ui/chip-select';
import { QChildTabs } from '../../../ui/child-tabs';
import { QLedgerCard } from '../../../ui/ledger-card';
import { QPageHeader } from '../../../ui/page-header';
import { ActiveChildStore } from '../data/active-child.store';
import { ScheduleDraft, SessionKind } from '../data/sessions.copy';
import { SessionsStore } from '../data/sessions.store';
import { SportScheduleStore } from '../data/sport-schedule.store';
import { QSchedulesPanel } from './schedule-panel';

const C = LocaleKeys.childApp;

/** The two ledgers the parent writes on the child's behalf, in the Flutter order. */
const KINDS: readonly SessionKind[] = ['study', 'sport'];

/**
 * `sessions_provider.dart`'s screen: the picked child's study and sport history
 * and the sport schedule the family keeps. Sessions are logged by the child
 * from its own app; `children/{id}/study|sports` answer with the same payload
 * the child's screens read, so both clients see the same ledger.
 */
@Component({
  selector: 'q-parent-sessions-screen',
  imports: [
    QChildTabs,
    QChipSelect,
    QLedgerCard,
    QPageHeader,
    QSchedulesPanel,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-page-header [title]="title()" />

    <div class="q-stack q-page">
      <q-child-tabs [children]="children()" [activeId]="activeId()" (selected)="pick($event)" />

      @if (!activeId()) {
        <p class="q-muted">{{ LocaleKeys.parentSessions.selectChildError | q }}</p>
      } @else {
        <q-chip-select [options]="tabs()" [selected]="kind()" (chosen)="switchTo($event)" />

        <q-ledger-card [port]="ledger" />

        <q-schedule-panel
          [rows]="schedules.schedules()"
          [sports]="sportOptions()"
          [days]="schedules.days()"
          [loading]="schedules.loading()"
          [busy]="schedules.busy()"
          [error]="schedules.error()"
          (added)="addSchedule($event)"
          (removed)="removeSchedule($event)"
        />
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export default class SessionsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly family = inject(ActiveChildStore);
  protected readonly ledger = inject(SessionsStore);
  protected readonly schedules = inject(SportScheduleStore);
  private readonly i18n = inject(I18nService);

  protected readonly children = this.family.children;
  protected readonly activeId = this.family.activeId;

  protected readonly kind = this.ledger.kind;

  protected readonly title = computed(() => this.i18n.t(this.ledger.copy().title));

  protected readonly tabs = computed<ChipOption[]>(() =>
    KINDS.map((kind) => ({
      value: kind,
      label: kind === 'study' ? C.studyTitle : C.sportTitle,
    })),
  );

  /** The sheet's chips carry the sport's own name, so the id is looked up on save. */
  protected readonly sportOptions = computed(() =>
    this.schedules.sports().map((sport) => ({
      code: sport.name,
      label: sport.emoji ? `${sport.emoji} ${sport.name}` : sport.name,
    })),
  );

  async ngOnInit(): Promise<void> {
    await this.family.load();
    await Promise.all([this.ledger.load(this.kind()), this.schedules.load()]);
  }

  protected async pick(id: string): Promise<void> {
    this.family.select(id);
    await Promise.all([this.ledger.load(this.kind()), this.schedules.load()]);
  }

  protected async switchTo(value: string): Promise<void> {
    const kind = KINDS.find((candidate) => candidate === value);
    if (kind && kind !== this.kind()) await this.ledger.load(kind);
  }

  protected async addSchedule(draft: ScheduleDraft): Promise<void> {
    await this.schedules.add(draft);
  }

  protected async removeSchedule(id: string): Promise<void> {
    await this.schedules.remove(id);
  }
}
