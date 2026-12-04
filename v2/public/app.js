const preview = document.querySelector('#preview');
const status = document.querySelector('#status');
const results = document.querySelector('#results');
const items = document.querySelector('#items');
const categories = document.querySelector('#categories');
const currency = new Intl.NumberFormat('en-KR', { style: 'currency', currency: 'KRW' });
const inputs = [...document.querySelectorAll('input[type=file]')];
let previewUrl;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderMenu(menu, active = null) {
  const groups = [...new Set(menu.map(item => item.category))];
  categories.replaceChildren();
  if (groups.length > 1) {
    for (const group of [null, ...groups]) {
      const button = element('button', group ?? 'All');
      button.setAttribute('aria-pressed', String(active === group));
      button.addEventListener('click', () => {
        renderMenu(menu, group);
        categories.querySelector('[aria-pressed=true]')?.focus();
      });
      categories.append(button);
    }
  }
  items.replaceChildren();
  for (const dish of menu) {
    if (active && dish.category !== active) continue;
    const card = element('li', '');
    const name = element('h3', dish.english || dish.name);
    if (!dish.english) name.lang = 'ko';
    card.append(name);
    if (dish.price !== null) card.append(element('strong', currency.format(dish.price), 'price'));
    if (dish.english) {
      const korean = element('p', dish.name, 'original');
      korean.lang = 'ko';
      card.append(korean);
    }
    if (dish.description) card.append(element('p', dish.description, 'description'));
    if (dish.heat) card.append(element('span', dish.heat, 'tag'));
    items.append(card);
  }
}

for (const input of inputs) {
  input.addEventListener('change', async () => {
    const [photo] = input.files;
    input.value = '';
    if (!photo) return;
    results.hidden = true;
    if (photo.size > 6 * 1024 * 1024) {
      status.textContent = 'Choose a photo under 6 MB.';
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(photo);
    preview.src = previewUrl;
    preview.hidden = false;
    document.querySelector('#hint').hidden = true;
    inputs.forEach(control => { control.disabled = true; });
    status.textContent = 'Reading your menu…';
    try {
      const response = await fetch('/api/scan', { method: 'POST', body: photo });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      document.querySelector('#transcript').textContent = result.text;
      document.querySelector('#raw').hidden = !result.text;
      renderMenu(result.items);
      results.hidden = !result.text && result.items.length === 0;
      status.textContent = result.items.length
        ? `Found ${result.items.length} menu ${result.items.length === 1 ? 'item' : 'items'}. Check names and prices against the photo.`
        : 'No menu items found. Try a closer, brighter photo.';
    } catch (error) {
      status.textContent = error.message || 'Try scanning again.';
    } finally {
      inputs.forEach(control => { control.disabled = false; });
    }
  });
}
