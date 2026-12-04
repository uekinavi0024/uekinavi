import {applicableSymptoms, machinePowers, models, powers} from './machine-repair-data.js?v=2';

const form = document.getElementById('diagnosis');
if (form) {
  const {machine, maker, power, model, symptom} = form.elements;
  const options = document.getElementById('models');
  const result = document.getElementById('result');

  function updateOptions() {
    const supported = machinePowers[machine.value] || Object.keys(powers);
    for (const option of power.options) option.disabled = Boolean(option.value && !supported.includes(option.value));
    if (power.selectedOptions[0]?.disabled) power.value = '';
    const previous = symptom.value;
    const matches = applicableSymptoms(machine.value, maker.value, power.value);
    symptom.replaceChildren(new Option(machine.value ? '症状を選択' : '先に機械を選択', ''),
      ...matches.map(item => new Option(item.name, item.id)));
    if (matches.some(item => item.id === previous)) symptom.value = previous;
    symptom.disabled = !machine.value;
    options.replaceChildren(...models.filter(item => item.machine === machine.value &&
      (!maker.value || maker.value === 'unknown' || item.maker === maker.value) &&
      (!power.value || item.power === power.value)).map(item => new Option(item.name, item.name)));
  }

  for (const field of [machine, maker, power]) {
    field.addEventListener('change', () => {
      model.value = '';
      updateOptions();
    });
  }
  form.addEventListener('input', () => {
    if (result) result.hidden = true;
  });
  updateOptions();
}

const dialog = document.getElementById('repair-zoom');
if (dialog?.showModal) {
  const expanded = dialog.querySelector('img');
  const caption = dialog.querySelector('p');
  for (const link of document.querySelectorAll('.zoom-image')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      expanded.src = link.href;
      expanded.alt = link.querySelector('img').alt;
      caption.textContent = expanded.alt;
      dialog.showModal();
    });
  }
}
