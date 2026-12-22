const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/ZE74RLQBVD';

const nodes = {
  web: { label: '01 · Веб-интерфейс', title: 'Проверяем пользовательские сценарии', text: 'Сопоставляем действия пользователя с вызовами API и проверяем, какие изменения могут затронуть интерфейс.', edges: ['web'] },
  api: { label: '02 · Сервис API', title: 'Проверяем связи модулей', text: 'Смотрим, какие сценарии затрагивает изменение API и где нужны отдельные проверки перед релизом.', edges: ['web','billing','crm','storage'] },
  billing: { label: '03 · Платежи', title: 'Выявляем критические зависимости', text: 'Проверяем обработку оплат и связь с хранилищем: сбой на одном участке может затронуть весь сценарий.', edges: ['billing','billing-storage'] },
  crm: { label: '04 · CRM', title: 'Проверяем границы интеграций', text: 'Изучаем обмен данными с внешней системой и описываем последствия изменения контрактов.', edges: ['crm'] },
  storage: { label: '05 · Хранилище', title: 'Проверяем связанные данные', text: 'Выявляем, какие модули зависят от модели данных и что необходимо учесть при её изменении.', edges: ['storage','billing-storage'] }
};

const diagram = document.getElementById('diagram');
function selectNode(key) {
  const info = nodes[key];
  diagram.querySelectorAll('[data-node]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.node === key)));
  diagram.querySelectorAll('[data-edge]').forEach(edge => edge.classList.toggle('active', info.edges.includes(edge.dataset.edge)));
  document.getElementById('insightLabel').textContent = info.label;
  document.getElementById('insightTitle').textContent = info.title;
  document.getElementById('insightText').textContent = info.text;
}
diagram.querySelectorAll('[data-node]').forEach(button => button.addEventListener('click', () => selectNode(button.dataset.node)));
selectNode('api');

const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
function closeMenu() {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
}
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

const form = document.getElementById('leadForm');
const status = document.getElementById('formStatus');
function showStatus(text, error = false) {
  status.textContent = text;
  status.classList.toggle('error', error);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const fields = form.elements;
  const invalid = [fields.name, fields.phone, fields.consent].filter(field => {
    const invalidField = field.type === 'checkbox' ? !field.checked : field.value.trim().length < 2;
    field.setAttribute('aria-invalid', String(invalidField));
    return invalidField;
  });
  if (invalid.length) {
    showStatus('Укажите имя, контакт и подтвердите согласие на обработку данных.', true);
    invalid[0].focus();
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  showStatus('Отправляем заявку…');
  try {
    const response = await fetch(LEAD_ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: fields.name.value.trim(), phone: fields.phone.value.trim(),
        'Компания': fields.company.value.trim(), 'Описание системы': fields.message.value.trim(),
        'Согласие на обработку ПД': 'да', _gotcha: fields._gotcha.value
      })
    });
    if (!response.ok) throw new Error(String(response.status));
    const result = await response.json();
    if (!result.ok) throw new Error('delivery');
    form.reset();
    showStatus('Заявка отправлена. Свяжемся с вами по указанному контакту.');
  } catch {
    showStatus('Не удалось отправить заявку. Свяжитесь с нами по указанным контактам или в Telegram.', true);
  } finally {
    button.disabled = false;
  }
});
