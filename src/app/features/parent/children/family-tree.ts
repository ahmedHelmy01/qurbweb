import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ParentChild } from '../data/parent.models';
import { stageLabel } from './child-labels';

/**
 * `family_tree_card.dart`: the parent on top and every child hanging off one
 * branch. Flutter draws the curves with a CustomPainter; the web draws the same
 * tree with a flex row and one rule per limb, so the branches mirror themselves
 * when the language flips to Arabic.
 */
@Component({
  selector: 'q-family-tree',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card tree" [attr.aria-label]="LocaleKeys.parentChildren.familyTreeTitle | q">
      <header class="head">
        <span class="mark" aria-hidden="true">🌳</span>
        <strong class="title">{{ LocaleKeys.parentChildren.familyTreeTitle | q }}</strong>
        <span class="count">{{ LocaleKeys.parentChildren.memberCount | q: { count: members() } }}</span>
      </header>

      <div class="canvas">
        <div class="node node--root">
          <span class="face face--root" aria-hidden="true">{{ rootEmoji() }}</span>
          <span class="who">{{ rootName() }}</span>
        </div>

        @if (kids().length > 0) {
          <span class="stem" aria-hidden="true"></span>
          <div class="limbs" [style.--limbs]="kids().length">
            @for (kid of kids(); track kid.id) {
              <div class="limb">
                <button
                  type="button"
                  class="node"
                  [class.node--on]="kid.id === activeId()"
                  [attr.aria-pressed]="kid.id === activeId()"
                  (click)="picked.emit(kid.id)"
                >
                  <span class="face" [class.face--live]="kid.isOnline" aria-hidden="true">
                    {{ kid.avatarEmoji }}
                  </span>
                  <span class="who">{{ kid.name }}</span>
                  <span class="badge">{{ kid.stageLabel }}</span>
                </button>
              </div>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .tree {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .head {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
      }
      .mark {
        display: grid;
        place-items: center;
        inline-size: 30px;
        block-size: 30px;
        border-radius: var(--q-radius-sm);
        background: var(--q-primary-light);
        font-size: var(--q-size-md);
      }
      .title {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      .count {
        margin-inline-start: auto;
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .canvas {
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .stem {
        inline-size: 2px;
        block-size: 16px;
        background: var(--q-primary-light);
      }
      /* One rule across, one tick per limb — the branches the painter draws. */
      .limbs {
        position: relative;
        display: flex;
        inline-size: 100%;
        padding-block-start: 16px;
      }
      .limbs::before {
        content: '';
        position: absolute;
        inset-block-start: 0;
        inset-inline: calc(50% / var(--limbs));
        block-size: 2px;
        border-radius: var(--q-radius-pill);
        background: var(--q-primary-light);
      }
      .limb {
        flex: 1 1 0;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .limb::before {
        content: '';
        inline-size: 2px;
        block-size: 14px;
        background: var(--q-primary-light);
      }
      .node {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--q-space-1);
        inline-size: 100%;
        border: 0;
        background: none;
        font: inherit;
        cursor: pointer;
        padding: var(--q-space-1);
      }
      .node--root {
        cursor: default;
      }
      .face {
        display: grid;
        place-items: center;
        inline-size: 54px;
        block-size: 54px;
        border-radius: var(--q-radius-pill);
        font-size: var(--q-size-2xl);
        background:
          linear-gradient(var(--q-surface), var(--q-surface)) padding-box,
          linear-gradient(135deg, var(--q-gradient-start), var(--q-gradient-end)) border-box;
        border: 2px solid transparent;
        transition: box-shadow var(--q-transition);
      }
      .face--root {
        inline-size: 60px;
        block-size: 60px;
      }
      .node--on .face {
        box-shadow: 0 0 0 4px var(--q-primary-light);
      }
      .node--on .who {
        color: var(--q-primary);
        font-weight: 900;
      }
      .who {
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text);
        max-inline-size: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .badge {
        font-size: 10px;
        color: var(--q-text-hint);
      }
      /* A child reporting a fix right now gets the pulse Flutter animates in. */
      .face--live {
        position: relative;
      }
      .face--live::after {
        content: '';
        position: absolute;
        inset-block-end: 2px;
        inset-inline-end: 2px;
        inline-size: 10px;
        block-size: 10px;
        border-radius: var(--q-radius-pill);
        background: var(--q-success);
        border: 2px solid var(--q-surface);
      }
    `,
  ],
})
export class QFamilyTree {
  protected readonly LocaleKeys = LocaleKeys;

  readonly children = input.required<readonly ParentChild[]>();
  readonly activeId = input<string | null>(null);
  readonly rootName = input('');
  readonly rootEmoji = input('👨‍👩‍👧');

  @Output() readonly picked = new EventEmitter<string>();

  private readonly i18n = inject(I18nService);

  readonly kids = computed(() =>
    this.children().map((child) => ({ ...child, stageLabel: stageLabel(this.i18n, child.stage) })),
  );

  /** The parent node counts as a member, exactly like `FamilyTreeData.memberCount`. */
  protected readonly members = computed(() => this.children().length + 1);
}
