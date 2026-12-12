// The Material Symbols the app uses (rounded style), as SVG text bundled by esbuild, ready to put in the HTML.
import today from '@material-symbols/svg-400/rounded/today.svg';
import todayFill from '@material-symbols/svg-400/rounded/today-fill.svg';
import calendarMonth from '@material-symbols/svg-400/rounded/calendar_month.svg';
import calendarMonthFill from '@material-symbols/svg-400/rounded/calendar_month-fill.svg';
import history from '@material-symbols/svg-400/rounded/history.svg';
import historyFill from '@material-symbols/svg-400/rounded/history-fill.svg';
import settings from '@material-symbols/svg-400/rounded/settings.svg';
import settingsFill from '@material-symbols/svg-400/rounded/settings-fill.svg';
import chevronLeft from '@material-symbols/svg-400/rounded/chevron_left.svg';
import chevronRight from '@material-symbols/svg-400/rounded/chevron_right.svg';
import pill from '@material-symbols/svg-400/rounded/pill.svg';
import prescriptions from '@material-symbols/svg-400/rounded/prescriptions.svg';
import eventRepeat from '@material-symbols/svg-400/rounded/event_repeat.svg';
import eventBusy from '@material-symbols/svg-400/rounded/event_busy.svg';
import snooze from '@material-symbols/svg-400/rounded/snooze.svg';
import schedule from '@material-symbols/svg-400/rounded/schedule.svg';
import notifications from '@material-symbols/svg-400/rounded/notifications.svg';
import notificationsOff from '@material-symbols/svg-400/rounded/notifications_off.svg';
import alarm from '@material-symbols/svg-400/rounded/alarm.svg';
import backup from '@material-symbols/svg-400/rounded/settings_backup_restore.svg';
import translate from '@material-symbols/svg-400/rounded/translate.svg';
import checkCircle from '@material-symbols/svg-400/rounded/check_circle.svg';
import skipNext from '@material-symbols/svg-400/rounded/skip_next.svg';
import del from '@material-symbols/svg-400/rounded/delete.svg';
import edit from '@material-symbols/svg-400/rounded/edit.svg';
import add from '@material-symbols/svg-400/rounded/add.svg';
import check from '@material-symbols/svg-400/rounded/check.svg';
import contentCopy from '@material-symbols/svg-400/rounded/content_copy.svg';
import contentPaste from '@material-symbols/svg-400/rounded/content_paste.svg';
import info from '@material-symbols/svg-400/rounded/info.svg';
import stacks from '@material-symbols/svg-400/rounded/stacks.svg';

const SVG = { today, todayFill, calendarMonth, calendarMonthFill, history, historyFill, settings, settingsFill, chevronLeft, chevronRight,
  pill, prescriptions, eventRepeat, eventBusy, snooze, schedule, notifications, notificationsOff, alarm, backup, translate,
  checkCircle, skipNext, del, edit, add, check, contentCopy, contentPaste, info, stacks };
// The attributes are added once, not at every use: icons are decorative, the text next to them says what they mean.
const ICONS = Object.fromEntries(Object.entries(SVG).map(([k, v]) => [k, v.replace('<svg', '<svg class="i" aria-hidden="true" focusable="false"')]));
export const icon = name => ICONS[name];
