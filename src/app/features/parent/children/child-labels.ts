import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { ChildDream } from '../../shared/dream/dream.models';
import { ParentChild } from '../data/parent.models';

/** `add_child_dialog.dart`'s `_stages`: the value the server stores, with its label. */
export const STAGE_OPTIONS: readonly { value: string; label: LocaleKey }[] = [
  { value: 'kindergarten', label: LocaleKeys.parentChildren.stageKindergartenEmoji },
  { value: 'school', label: LocaleKeys.parentChildren.stageSchoolEmoji },
  { value: 'prep', label: LocaleKeys.parentChildren.stagePrepEmoji },
  { value: 'secondary', label: LocaleKeys.parentChildren.stageSecondaryEmoji },
];

/** The segmented `male` / `female` control, i.e. Flutter's `SegmentedButton`. */
export const GENDER_OPTIONS: readonly { value: string; label: LocaleKey }[] = [
  { value: 'male', label: LocaleKeys.parentChildren.genderMale },
  { value: 'female', label: LocaleKeys.parentChildren.genderFemale },
];

// A server that already localised the stage answers with the Arabic word; both
// spellings have to reach the same label, or the badge would be untranslated.
const STAGE_LABELS: Record<string, LocaleKey> = {
  kindergarten: LocaleKeys.parentChildren.stageKindergarten,
  school: LocaleKeys.parentChildren.stageSchool,
  prep: LocaleKeys.parentChildren.stagePrep,
  secondary: LocaleKeys.parentChildren.stageSecondary,
  روضة: LocaleKeys.parentChildren.stageKindergarten,
  مدرسة: LocaleKeys.parentChildren.stageSchool,
  إعدادي: LocaleKeys.parentChildren.stagePrep,
  ثانوي: LocaleKeys.parentChildren.stageSecondary,
};

/** `ManageChildrenScreen._stageBadge` — an unknown stage is shown as it arrived. */
export function stageLabel(i18n: I18nService, stage: string): string {
  const key = STAGE_LABELS[stage];
  if (key !== undefined) return i18n.t(key);
  return stage === '' ? i18n.t(LocaleKeys.parentChildren.stageDefaultChild) : stage;
}

/** `add_child_dialog.dart`: the two segments, and anything else reads as a boy. */
export function genderLabel(i18n: I18nService, gender: string): string {
  return gender === 'female'
    ? i18n.t(LocaleKeys.parentChildren.genderFemale)
    : i18n.t(LocaleKeys.parentChildren.genderMale);
}

/**
 * The dream the parent sees under their child: the server's own emoji then its
 * title. A child who has not picked one gets an empty string, so the row hides.
 */
export function dreamLine(dream: ChildDream | null): string {
  if (dream === null || dream.title === '') return '';
  return dream.emoji === null ? dream.title : `${dream.emoji} ${dream.title}`;
}

/**
 * `ChildSummary.displayAge`: the age the server sent wins, otherwise the years
 * between the birth date and today. No date at all means no line, not a zero.
 */
export function displayAge(
  i18n: I18nService,
  child: ParentChild,
  record: ParentChild | null,
): string | null {
  const sent = child.age ?? record?.age;
  if (sent) return sent;
  const raw = child.birthDate ?? record?.birthDate;
  if (!raw) return null;
  const years = yearsOld(raw);
  return years === null ? null : i18n.t(LocaleKeys.parentChildren.ageYears, { years });
}

/** Whole years between a `yyyy-MM-dd` birth date and today. */
function yearsOld(raw: string): number | null {
  const birth = new Date(raw);
  if (!Number.isFinite(birth.getTime())) return null;
  const today = new Date();
  let years = today.getFullYear() - birth.getFullYear();
  const hadBirthday =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  if (!hadBirthday) years -= 1;
  return years >= 0 ? years : null;
}
