const PaletteStudio = (() => {
  const presets = [
    { name: 'EJERCILUCAS Original', accent: '#FF4B6E', accentDark: '#E23F5F', mint: '#5EEAD4', tertiary: '#FF8FA3' },
    { name: 'Océano eléctrico', accent: '#38BDF8', accentDark: '#0284C7', mint: '#2DD4BF', tertiary: '#A78BFA' },
    { name: 'Naranja deportivo', accent: '#FB7185', accentDark: '#E11D48', mint: '#FBBF24', tertiary: '#F97316' },
    { name: 'Verde rendimiento', accent: '#22C55E', accentDark: '#15803D', mint: '#5EEAD4', tertiary: '#84CC16' }
  ];

  const root = document.documentElement;
  const storageKey = 'ejercilucas-palette';

  function apply(preset) {
    root.style.setProperty('--color-accent', preset.accent);
    root.style.setProperty('--color-accent-dark', preset.accentDark);
    root.style.setProperty('--color-mint', preset.mint);
    root.style.setProperty('--color-tertiary', preset.tertiary);
    root.style.setProperty('--grad-accent', `linear-gradient(135deg, ${preset.accent}, ${preset.mint})`);
    root.style.setProperty('--grad-hero', `linear-gradient(135deg, ${preset.accent}, ${preset.tertiary}, ${preset.mint})`);
    root.style.setProperty('--grad-soft', `linear-gradient(135deg, ${preset.accent}28, ${preset.mint}1A)`);
  }

  function save(preset) {
    localStorage.setItem(storageKey, JSON.stringify(preset));
  }

  function load() {
    try {
      const preset = JSON.parse(localStorage.getItem(storageKey));
      if (preset) apply(preset);
    } catch (_) {}
  }

  function render() {
    const host = document.getElementById('studio-body');
    host.innerHTML = `
      <span class="studio-label">Paletas completas</span>
      <div class="palette-grid">
        ${presets.map((preset, index) => `
          <button type="button" class="palette-card-opt" data-palette="${index}">
            <span class="palette-mini-bar" style="background:linear-gradient(135deg,${preset.accent},${preset.mint})"></span>
            <span class="palette-opt-name">${preset.name}</span>
          </button>`).join('')}
      </div>
      <label class="field">Acento principal
        <input id="palette-accent" type="color" value="${getComputedStyle(root).getPropertyValue('--color-accent').trim() || '#FF4B6E'}">
      </label>
      <label class="field">Color secundario
        <input id="palette-mint" type="color" value="${getComputedStyle(root).getPropertyValue('--color-mint').trim() || '#5EEAD4'}">
      </label>
      <button type="button" class="btn-primary" id="palette-save">Guardar combinación</button>
      <button type="button" class="btn-secondary" id="palette-reset">Restaurar original</button>`;

    host.querySelectorAll('[data-palette]').forEach(button => {
      button.addEventListener('click', () => {
        const preset = presets[Number(button.dataset.palette)];
        apply(preset);
        save(preset);
        render();
      });
    });

    host.querySelector('#palette-accent').addEventListener('input', e => {
      root.style.setProperty('--color-accent', e.target.value);
    });
    host.querySelector('#palette-mint').addEventListener('input', e => {
      root.style.setProperty('--color-mint', e.target.value);
    });
    host.querySelector('#palette-save').addEventListener('click', () => {
      const accent = host.querySelector('#palette-accent').value;
      const mint = host.querySelector('#palette-mint').value;
      const custom = { name: 'Combinación personalizada', accent, accentDark: accent, mint, tertiary: mint };
      apply(custom);
      save(custom);
      if (window.Utils) Utils.toast('Paleta guardada', 'success');
    });
    host.querySelector('#palette-reset').addEventListener('click', () => {
      localStorage.removeItem(storageKey);
      apply(presets[0]);
      render();
    });
  }

  function open() {
    render();
    document.getElementById('studio-drawer').classList.add('open');
    document.getElementById('studio-backdrop').classList.add('open');
  }

  function close() {
    document.getElementById('studio-drawer').classList.remove('open');
    document.getElementById('studio-backdrop').classList.remove('open');
  }

  function init() {
    load();
    document.getElementById('btn-open-studio').addEventListener('click', open);
    document.getElementById('btn-close-studio').addEventListener('click', close);
    document.getElementById('studio-backdrop').addEventListener('click', close);
  }

  return { init };
})();
