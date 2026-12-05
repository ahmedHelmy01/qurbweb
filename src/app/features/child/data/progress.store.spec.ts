import { progressLogBody } from './progress.store';

/**
 * The live study/sport endpoints validate the catalog id. These cases pin the
 * body the child screen sends, so a name-only regression fails here instead of
 * surfacing as a 422 "field required" on the device.
 */
describe('progress log bodies', () => {
  it('sends the study subject id, not the name', () => {
    expect(progressLogBody('study', 60, 'رياضيات', '7')).toEqual({
      minutes: 60,
      subject_id: 7,
    });
  });

  it('sends the sport type id, not the name', () => {
    expect(progressLogBody('sport', 30, 'سباحة', '3')).toEqual({
      minutes: 30,
      sport_type_id: 3,
    });
  });

  it('keeps a non-numeric id as-is', () => {
    expect(progressLogBody('study', 45, 'علوم', 'subject-uuid')).toEqual({
      minutes: 45,
      subject_id: 'subject-uuid',
    });
  });

  it('falls back to the name only when the row has no id', () => {
    expect(progressLogBody('study', 45, 'علوم')).toEqual({
      minutes: 45,
      subject: 'علوم',
    });
  });

  it('leaves the hifz body unchanged', () => {
    expect(progressLogBody('hifz', 2, 'الملك')).toEqual({
      pages: 2,
      type: 'new',
      surah_name: 'الملك',
    });
  });
});
