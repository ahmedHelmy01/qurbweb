import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';

const S = LocaleKeys.childShared;

/** One checkpoint on the road to the dream, exactly as the app draws it. */
export interface DreamMilestone {
  readonly emoji: string;
  readonly title: string;
  readonly message: string;
  /** The raw ratio — the bar clamps it, the row decides whether to show it at all. */
  readonly progress: number;
  readonly done: boolean;
  /** False when the server never reported the count, so the row says "not counted". */
  readonly known: boolean;
}

/** The four counts the journey is built from; a `null` is a number the backend omitted. */
export interface JourneyInputs {
  readonly activeDays: number | null;
  readonly activeDaysLast30: number | null;
  readonly studyHoursThisMonth: number;
  readonly totalPoints: number | null;
}

interface Checkpoint {
  readonly emoji: string;
  readonly title: LocaleKey;
  readonly message: LocaleKey;
  readonly value: number;
  readonly need: number;
  readonly known: boolean;
}

/**
 * `journeyMilestones()` from `dream_models.dart`: four checkpoints from what the
 * server reported and nothing else. The last-30-days window has no endpoint, so
 * that row arrives as `null` and the card prints "not counted" instead of a 0%
 * bar that would look like real progress.
 */
export function journeyMilestones(i18n: I18nService, inputs: JourneyInputs): DreamMilestone[] {
  const checkpoints: Checkpoint[] = [
    {
      emoji: '🚩',
      title: S.milestoneStartTitle,
      message: S.milestoneStartMessage,
      value: inputs.activeDays ?? 0,
      need: 7,
      known: inputs.activeDays !== null,
    },
    {
      emoji: '🎯',
      title: S.milestoneMonthTitle,
      message: S.milestoneMonthMessage,
      value: inputs.activeDaysLast30 ?? 0,
      need: 25,
      known: inputs.activeDaysLast30 !== null,
    },
    {
      emoji: '📚',
      title: S.milestoneStudyTitle,
      message: S.milestoneStudyMessage,
      value: inputs.studyHoursThisMonth,
      need: 40,
      known: true,
    },
    {
      emoji: '🏁',
      title: S.milestoneDreamTitle,
      message: S.milestoneDreamMessage,
      value: inputs.totalPoints ?? 0,
      need: 1000,
      known: inputs.totalPoints !== null,
    },
  ];

  return checkpoints.map((point) => ({
    emoji: point.emoji,
    title: i18n.t(point.title),
    message: i18n.t(point.message),
    progress: point.value / point.need,
    done: point.value >= point.need,
    known: point.known,
  }));
}
