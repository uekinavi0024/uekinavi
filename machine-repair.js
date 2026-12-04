import {applicableSymptoms, models} from './machine-repair-data.js';

const form = document.getElementById('diagnosis');
const {machine, maker, power, model, symptom} = form.elements;
const options = document.getElementById('models');
const result = document.getElementById('result');

function updateSymptomOptions() {
  const previous = symptom.value;
  const complete = Boolean(machine.value && maker.value && power.value);
  const matches = complete ? applicableSymptoms(machine.value, maker.value, power.value) : [];
  symptom.replaceChildren(new Option(complete ? '症状を選択' : '機械・メーカー・動力方式を選択', ''),
    ...matches.map(item => new Option(item.name, item.id)));
  if (matches.some(item => item.id === previous)) symptom.value = previous;
  symptom.disabled = !complete;
  options.replaceChildren(...models.filter(item => item.machine === machine.value &&
    item.maker === maker.value && item.power === power.value).map(item => new Option(item.name, item.name)));
}

for (const field of [machine, maker, power]) {
  field.addEventListener('change', () => {
    model.value = '';
    updateSymptomOptions();
  });
}
form.addEventListener('input', () => {
  if (result) result.hidden = true;
});
updateSymptomOptions();
