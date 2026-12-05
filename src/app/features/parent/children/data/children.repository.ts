import { Observable } from 'rxjs';
import { Injectable, inject } from '@angular/core';
import { LocaleKey, LocaleKeys } from '../../../../core/i18n/locale-keys';
import { ApiResult, apiFailure, apiSuccess } from '../../../../core/network/api-result';
import { ApiException, ApiErrorType } from '../../../../core/network/api-exception';
import { callApi } from '../../../../core/network/call-api';
import { ParentRemote } from '../../data/parent.remote';
import { parseCreatedChild, parseInviteCode } from '../../data/parent-children.parsers';
import { parseChildDetails } from '../../data/parent.parsers';
import { parseActiveDream } from '../../../shared/dream/dream.parsers';

/** What the add-child sheet collects; a field the parent left empty is not sent. */
export interface NewChild {
  readonly name: string;
  readonly birthDate: string | null;
  readonly stage: string;
  readonly gender: string;
}

/**
 * `children_repository.dart`: the one child record, the invite code and its
 * regeneration, and the new profile, plus the dream read the app never grew a
 * parent side for. A code the server did not send is a failure
 * with the Dart client's own wording — never an empty box on the screen.
 */
@Injectable({ providedIn: 'root' })
export class ParentChildrenRepository {
  private readonly remote = inject(ParentRemote);

  details(childId: string) {
    return callApi(
      this.remote.childDetails(childId),
      parseChildDetails,
      LocaleKeys.parentChildren.childDetailsError,
    );
  }

  /**
   * `GET /children/{id}/dream`. The child owns the dream and the server keeps it,
   * so the parent gets the same card the child's own screen shows — or `null` for
   * a child who has not picked one yet. There is no parent-side write: the live
   * route answers `Allow: GET,HEAD`.
   */
  dream(childId: string) {
    return callApi(
      this.remote.childDream(childId),
      parseActiveDream,
      LocaleKeys.childApp.errDreamLoad,
    );
  }

  addChild(values: NewChild) {
    return callApi(
      this.remote.addChild(bodyOf(values)),
      parseCreatedChild,
      LocaleKeys.parentChildren.addChildError,
    );
  }

  updateChild(childId: string, values: NewChild) {
    return callApi(
      this.remote.updateChild(childId, bodyOf(values)),
      parseChildDetails,
      LocaleKeys.parentChildren.childDetailsError,
    );
  }

  removeChild(childId: string) {
    return callApi(this.remote.removeChild(childId), () => true, LocaleKeys.common.error);
  }

  inviteCode(childId: string): Promise<ApiResult<string>> {
    return this.code(
      this.remote.inviteCode(childId),
      LocaleKeys.parentChildren.inviteCodeError,
      LocaleKeys.parentChildren.noActiveInviteCode,
    );
  }

  regenerateInviteCode(childId: string): Promise<ApiResult<string>> {
    return this.code(
      this.remote.regenerateInviteCode(childId),
      LocaleKeys.parentChildren.regenerateCodeError,
      LocaleKeys.parentChildren.generateCodeError,
    );
  }

  /** Both code reads answer the same way: the `_codeOf` walk, then the empty check. */
  private async code(
    source: Observable<unknown>,
    fallback: LocaleKey,
    emptyKey: LocaleKey,
  ): Promise<ApiResult<string>> {
    const read = await callApi(source, parseInviteCode, fallback);
    if (!read.ok) return read;
    if (read.data === null || read.data === '') {
      return apiFailure(new ApiException({ message: emptyKey, type: ApiErrorType.unknown }));
    }
    return apiSuccess(read.data);
  }
}

/** `ChildrenRemote.addChild`: only the fields the parent actually filled are sent. */
function bodyOf(values: NewChild): Record<string, unknown> {
  const body: Record<string, unknown> = { name: values.name.trim() };
  if (values.birthDate) body['birth_date'] = values.birthDate;
  if (values.stage !== '') body['stage'] = values.stage;
  if (values.gender !== '') body['gender'] = values.gender;
  return body;
}
