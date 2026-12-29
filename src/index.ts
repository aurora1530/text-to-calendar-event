import { getClipboardHTML } from './lib/clipboard';
import { type EventDates, makeGoogleCalendarEventURL } from './event/event';
import { makeGoogleCalendarEventParams } from './event/parser/main';
import { setPreview } from './lib/preview';
import { removeAllStyleAttributes } from './lib/html';
import { debounce } from './utils/debounce';
import { formatDateToDateAndTime } from './lib/date';

let eventParams = makeGoogleCalendarEventParams('');
let clipboardHtml: string | undefined;
const endTimeChoice = document.getElementById('endTimeChoice')!;
const endTimeSource = document.getElementById('endTimeSource') as HTMLSelectElement;
let previousChoices: string | undefined;

const updateEndTimeChoice = (dates?: EventDates): void => {
  if (!dates || dates.isAllday || !dates.endChoices) {
    endTimeChoice.hidden = true;
    previousChoices = undefined;
    return;
  }

  const { duration, explicit } = dates.endChoices;
  const key = [dates.start, duration, explicit].map(date => date.getTime()).join(',');
  if (key !== previousChoices) endTimeSource.value = 'duration';
  previousChoices = key;
  document.getElementById('durationEnd')!.textContent =
    `所要時間から計算（${formatDateToDateAndTime(duration)}）`;
  document.getElementById('explicitEnd')!.textContent =
    `入力した終了時刻（${formatDateToDateAndTime(explicit)}）`;
  endTimeChoice.hidden = false;
  dates.end = endTimeSource.value === 'explicit' ? explicit : duration;
};

const updateEventParams = (): boolean => {
  const inputText = (document.getElementById('eventDetails') as HTMLTextAreaElement).value;
  const text = clipboardHtml ? inputText.split('\n')[0] + '\n' + clipboardHtml : inputText;
  const button = document.getElementById('generateLink') as HTMLButtonElement;
  try {
    eventParams = makeGoogleCalendarEventParams(text);
    updateEndTimeChoice(eventParams.dates);
    setPreview(eventParams);
    button.disabled = false;
    return true;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    updateEndTimeChoice();
    document.getElementById('previewDate')!.innerText = error.message;
    button.disabled = true;
    return false;
  }
};

document?.getElementById('eventDetails')?.addEventListener('paste', async () => {
  const useHtml =
    (document.getElementById('useHtml') as HTMLInputElement)?.checked ?? false;
  clipboardHtml = useHtml ? await getClipboardHTML() : undefined;
  clipboardHtml = clipboardHtml ? removeAllStyleAttributes(clipboardHtml) : undefined;

  // Pasteイベントの処理が終わったら、手動でinputイベントをトリガーする
  const eventDetailsElement = document.getElementById('eventDetails') as HTMLTextAreaElement;
  const inputEvent = new Event('input', { bubbles: true });
  eventDetailsElement.dispatchEvent(inputEvent);
});

document?.getElementById('eventDetails')?.addEventListener(
  'input',
  debounce(updateEventParams, 200)
);

endTimeSource.addEventListener('change', updateEventParams);

document?.getElementById('generateLink')?.addEventListener('click', () => {
  if (!updateEventParams()) return;
  const eventUrl = makeGoogleCalendarEventURL(eventParams);

  window.open(eventUrl, '_blank');
});
