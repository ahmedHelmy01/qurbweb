import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { callApi } from '../../../core/network/call-api';
import { asList, root } from '../../../core/network/json';
import {
  parseAchievements,
  parseActivity,
  parseDevices,
  parseHifzHistory,
  parseMembers,
  parseOneChildReport,
  parseReport,
} from './parent-progress.parsers';
import {
  parseChecklist,
  parseChildLastKnownLocation,
  parseChildren,
  parseCoordinates,
  parseCrossings,
  parseDashboard,
  parseInsights,
  parseLocationRequest,
  parseNotifications,
  parsePlaces,
  parseTask,
} from './parent.parsers';
import { ParentRemote } from './parent.remote';

/**
 * `*_repository.dart` parity: every call answers `ApiResult`, failures carry the
 * server message, and each fallback string is the one the Flutter client uses
 * for that exact call.
 */
@Injectable({ providedIn: 'root' })
export class ParentRepository {
  private readonly remote = inject(ParentRemote);

  children() {
    return callApi(this.remote.children(), parseChildren, LocaleKeys.parentDashboard.childrenError);
  }
  dashboard() {
    return callApi(
      this.remote.dashboard(),
      parseDashboard,
      LocaleKeys.parentDashboard.errDashboard,
    );
  }
  insights() {
    return callApi(this.remote.insights(), parseInsights, LocaleKeys.parentDashboard.errInsights);
  }
  notifications() {
    return callApi(
      this.remote.notifications(),
      parseNotifications,
      LocaleKeys.parentNotifications.loadError,
    );
  }
  checklist(childId: string) {
    return callApi(
      this.remote.checklist(childId),
      parseChecklist,
      LocaleKeys.parentChecklist.tasksLoadError,
    );
  }
  tasks(childId: string) {
    return callApi(
      this.remote.tasks(childId),
      (p) => asList(p).map(parseTask),
      LocaleKeys.parentTasks.fetchError,
    );
  }
  places() {
    return callApi(this.remote.places(), parsePlaces, LocaleKeys.parentLocation.errPlacesLoad);
  }
  coordinates() {
    return callApi(this.remote.coordinates(), parseCoordinates, LocaleKeys.parentLocation.errLive);
  }
  childLocation(childId: string, childName = '', isOnline = false) {
    return callApi(
      this.remote.childLocation(childId),
      (payload) => parseChildLastKnownLocation(payload, childId, childName, isOnline),
      LocaleKeys.parentLocation.errLive,
    );
  }
  crossings(childId: string) {
    return callApi(
      this.remote.crossings(childId),
      parseCrossings,
      LocaleKeys.parentLocation.errCrossingsLoad,
    );
  }
  hifzHistory(childId: string) {
    return callApi(
      this.remote.hifzHistory(childId),
      parseHifzHistory,
      LocaleKeys.parentSessions.fetchHifzError,
    );
  }
  weeklyReport() {
    return callApi(this.remote.weeklyReport(), parseReport, LocaleKeys.parentReports.weeklyError);
  }
  monthlyReport() {
    return callApi(this.remote.monthlyReport(), parseReport, LocaleKeys.parentReports.monthlyError);
  }
  /** The picked child's own server rows over the same window as the family report. */
  childReport(childId: string, from: string, to: string) {
    return callApi(
      this.remote.childReport(childId, from, to),
      parseOneChildReport,
      LocaleKeys.parentReports.childReportError,
    );
  }
  devices(childId: string) {
    return callApi(
      this.remote.devices(childId),
      parseDevices,
      LocaleKeys.parentDashboard.trustError,
    );
  }
  detachDevice(deviceId: string) {
    return callApi(
      this.remote.detachDevice(deviceId),
      () => true,
      LocaleKeys.parentChildren.detachDeviceError,
    );
  }
  achievements(childId: string) {
    return callApi(
      this.remote.achievements(childId),
      parseAchievements,
      LocaleKeys.parentDashboard.momentsError,
    );
  }
  familyMembers() {
    return callApi(
      this.remote.familyMembers(),
      parseMembers,
      LocaleKeys.parentDashboard.childrenError,
    );
  }

  /** The parent only assigns and drops tasks; completing one is the child's check-in. */
  removeTask(taskId: string) {
    return callApi(this.remote.removeTask(taskId), () => true, LocaleKeys.parentTasks.deleteError);
  }
  addPlace(body: Record<string, unknown>) {
    return callApi(
      this.remote.addPlace(body),
      parsePlaceRow,
      LocaleKeys.parentLocation.errAddPlace,
    );
  }
  removePlace(id: string) {
    return callApi(
      this.remote.removePlace(id),
      () => true,
      LocaleKeys.parentLocation.errDeletePlace,
    );
  }
  requestLocation(childId: string) {
    return callApi(
      this.remote.requestLocation(childId),
      parseLocationRequest,
      LocaleKeys.parentLocation.errSendRequest,
    );
  }
  requestStatus(requestId: string) {
    return callApi(
      this.remote.requestStatus(requestId),
      parseLocationRequest,
      LocaleKeys.parentLocation.errRequestStatus,
    );
  }
  logHifz(childId: string, body: Record<string, unknown>) {
    return callApi(
      this.remote.logHifz(childId, body),
      parseActivity,
      LocaleKeys.parentSessions.logHifzError,
    );
  }
  markNotificationRead(id: string) {
    return callApi(
      this.remote.markNotificationRead(id),
      () => true,
      LocaleKeys.parentDashboard.errMarkRead,
    );
  }
  markAllNotificationsRead() {
    return callApi(
      this.remote.markAllNotificationsRead(),
      () => true,
      LocaleKeys.parentDashboard.errMarkRead,
    );
  }
  dismissInsight(id: string) {
    return callApi(
      this.remote.dismissInsight(id),
      () => true,
      LocaleKeys.parentDashboard.errDismissInsight,
    );
  }
  applyInsight(id: string) {
    return callApi(
      this.remote.applyInsight(id),
      () => true,
      LocaleKeys.parentDashboard.errApplyInsight,
    );
  }
}

const parsePlaceRow = (payload: unknown) => parsePlaces([root(payload)])[0];
