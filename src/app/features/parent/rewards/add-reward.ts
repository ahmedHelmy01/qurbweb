import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QField } from '../../../ui/field';
import { NewReward } from './data/rewards.repository';

/**
 * `add_server_reward_dialog.dart`: a name and an optional price, and nothing
 * else. An empty name never reaches the server — the Dart sheet simply ignores
 * the submit — and a price that does not parse is sent as no price, not as zero.
 */
@Component({
  selector: 'q-reward-add',
  imports: [FormsModule, QButton, QField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="q-card sheet" (ngSubmit)="submit()">
      <h4>{{ LocaleKeys.parentChildren.rewardNewTitle | q }}</h4>

      <q-field
        [placeholder]="LocaleKeys.parentChildren.rewardNameHint | q"
        [(ngModel)]="title"
        name="title"
        (enterPressed)="submit()"
      />
      <q-field
        [placeholder]="LocaleKeys.parentChildren.costOptionalHint | q"
        [(ngModel)]="cost"
        name="cost"
        (enterPressed)="submit()"
      />

      @if (missing()) {
        <p class="q-banner q-banner--error" role="alert">
          {{ LocaleKeys.parentRewardForm.nameRequired | q }}
        </p>
      }

      <div class="foot">
        <q-button variant="ghost" [block]="false" (pressed)="cancelled.emit()">
          {{ LocaleKeys.common.cancel | q }}
        </q-button>
        <q-button variant="gradient" type="submit" [block]="false" [loading]="busy()">
          {{ LocaleKeys.common.add | q }}
        </q-button>
      </div>
    </form>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .sheet h4 {
        margin: 0;
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-text);
      }
      .foot {
        display: flex;
        justify-content: flex-end;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export class QRewardAddSheet {
  protected readonly LocaleKeys = LocaleKeys;

  readonly busy = input(false);

  @Output() readonly saved = new EventEmitter<NewReward>();
  @Output() readonly cancelled = new EventEmitter<void>();

  protected title = '';
  protected cost = '';
  protected readonly missing = signal(false);

  protected submit(): void {
    const name = this.title.trim();
    if (name === '') {
      this.missing.set(true);
      return;
    }
    const parsed = Number(this.cost.trim());
    this.saved.emit({
      title: name,
      cost: this.cost.trim() === '' || !Number.isFinite(parsed) ? null : parsed,
      description: null,
    });
    this.title = '';
    this.cost = '';
    this.missing.set(false);
  }
}
