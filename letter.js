import { makeLoveCouple } from './characters.js';
import { sendLoveLetter } from './wallet.js';

(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'love-letter';
  dialog.setAttribute('aria-labelledby','letter-heading');
  dialog.innerHTML = `
    <header><h2 id="letter-heading">Послание Пете</h2><button class="letter-close" type="button" aria-label="Закрыть">×</button></header>
    <form>
      <div class="letter-sheet"><label for="letter-body">Дорогой Петя,</label>
        <textarea id="letter-body" maxlength="3000" required placeholder="Сегодня я хотела тебе сказать…" aria-label="Текст письма"></textarea>
        <span class="letter-sign">Твоя Соня <i>♡</i></span>
      </div>
      <div class="letter-actions"><span class="letter-count">0 / 3000</span><button class="btn" type="submit">Отправить за 35 сонек</button></div>
    </form>
    <div class="letter-theatre" hidden><div class="letter-envelope" aria-hidden="true"><i></i><b></b><em>♥</em></div></div>
    <p class="letter-status" role="status"></p>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const paper = dialog.querySelector('.letter-sheet');
  const body = form.querySelector('textarea');
  const send = form.querySelector('button');
  const close = dialog.querySelector('.letter-close');
  const theatre = dialog.querySelector('.letter-theatre');
  const status = dialog.querySelector('.letter-status');
  const count = dialog.querySelector('.letter-count');
  const couple = makeLoveCouple();
  theatre.append(couple);
  let busy = false;
  const pendingKey = 'sonya_pending_letter';
  let pending;
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingKey));
    if (saved && typeof saved.text === 'string' && typeof saved.id === 'string') pending = saved;
  } catch { /* A fresh draft can still be written. */ }
  let requestId = pending?.id;
  let sent = false;
  let writingTimer;
  let animationTimer;

  function dismiss() {
    if (!busy) dialog.close();
  }
  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => clearTimeout(animationTimer));
  window.openLoveLetter = () => {
    if (dialog.open) return;
    form.hidden = false;
    theatre.hidden = true;
    if (sent) {
      body.value = '';
      count.textContent = '0 / 3000';
      sent = false;
      requestId = undefined;
    }
    if (pending) {
      body.value = pending.text;
      count.textContent = body.value.length + ' / 3000';
    }
    body.readOnly = Boolean(pending);
    status.textContent = pending ? 'Ответ на отправку потерялся. Проверь статус письма, повторного списания не будет.' : '';
    send.textContent = pending ? 'Проверить отправку' : 'Отправить за 35 сонек';
    dialog.showModal();
    body.focus();
  };
  body.addEventListener('input', () => {
    count.textContent = body.value.length + ' / 3000';
    body.setCustomValidity('');
    requestId = undefined;
    paper.classList.add('writing');
    clearTimeout(writingTimer);
    writingTimer = setTimeout(() => paper.classList.remove('writing'), 350);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || sent) return;
    const message = body.value.trim();
    if (!message) {
      body.setCustomValidity('Напиши хотя бы пару слов.');
      body.reportValidity();
      return;
    }
    requestId ??= crypto.randomUUID();
    busy = true;
    close.disabled = send.disabled = body.readOnly = true;
    status.textContent = 'Отправляем письмо…';
    try {
      pending = {text:message, id:requestId};
      sessionStorage.setItem(pendingKey, JSON.stringify(pending));
      const result = await sendLoveLetter(message, requestId);
      sent = true;
      pending = undefined;
      sessionStorage.removeItem(pendingKey);
      form.hidden = true;
      theatre.hidden = false;
      const delivered = result.notified ?? result.delivered;
      let finalText = 'Письмо сохранено. Доставка в Telegram пока не подтверждена.';
      if (delivered) finalText = 'Прямое попадание! Письмо у Пети в Telegram.';
      if (result.notification === 'pending') finalText = 'Письмо сохранено. Отправим в Telegram, когда связь восстановится.';
      if (delivered) {
        theatre.classList.remove('throw-letter');
        void theatre.offsetWidth;
        theatre.classList.add('throw-letter');
        status.textContent = 'Соня запечатывает конверт…';
        animationTimer = setTimeout(() => { status.textContent = finalText; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2700);
      } else {
        theatre.classList.remove('throw-letter');
        status.textContent = finalText;
      }
    } catch (error) {
      if (error.final) {
        pending = undefined;
        requestId = undefined;
        sessionStorage.removeItem(pendingKey);
      }
      send.textContent = pending ? 'Проверить отправку' : 'Отправить за 35 сонек';
      status.textContent = error.message || 'Связь прервалась. Попробуй отправить ещё раз.';
    } finally {
      busy = false;
      close.disabled = send.disabled = false;
      body.readOnly = Boolean(pending);
      if (sent) close.focus();
    }
  });
})();
