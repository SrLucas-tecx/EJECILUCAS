/* ==========================================================================
   APP — punto de entrada: carga la base de datos y conecta la interfaz
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  Storage.load();
  State.init();
  UI.initModal();
  Help.init();
  PaletteStudio.init();

  // Modo oscuro según lo guardado
  UI.setDarkMode(Storage.get().settings.darkMode);

  // Navegación superior
  document.querySelectorAll('.nav-pill[data-tab], .brand[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => UI.switchTab(btn.dataset.tab));
  });

  // Barra inferior móvil
  document.querySelectorAll('.bn-item[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => UI.switchTab(btn.dataset.tab));
  });
  document.getElementById('bn-more').addEventListener('click', () => UI.switchTab('ajustes'));
  // Mantiene resaltada la pestaña activa en la barra inferior
  State.on('tab:changed', tab => {
    document.querySelectorAll('.bn-item[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  });

  // Selector de cliente activo (equivalente al selector de bazar activo)
  document.getElementById('client-select-global').addEventListener('change', e => {
    Clients.switchClient(e.target.value);
  });
  document.getElementById('btn-new-client-header').addEventListener('click', () => Clients.createClient());
  document.getElementById('btn-glossary').addEventListener('click', () => UI.openGlossary());

  // Menú rápido de respaldo
  const backupBtn = document.getElementById('backup-menu-btn');
  const backupMenu = document.getElementById('backup-menu');
  backupBtn.addEventListener('click', e => { e.stopPropagation(); backupMenu.classList.toggle('open'); });
  document.addEventListener('click', () => backupMenu.classList.remove('open'));
  document.getElementById('backup-export-quick').addEventListener('click', () => {
    Utils.download(`ejercilucas-respaldo-${Utils.todayISO()}.json`, Storage.exportJSON());
    Backup.markDone();
    UI.renderCurrentTab();
    Utils.toast('Respaldo descargado', 'success');
  });
  document.getElementById('dark-toggle-btn').addEventListener('click', () => {
    UI.setDarkMode(!Storage.get().settings.darkMode);
  });

  // Estado inicial de la interfaz
  Clients.renderSwitcher();
  UI.refreshActiveClientBanner();
  UI.switchTab('dashboard');

  // Quien empieza de cero ve la guía de inicio; a los demás solo se les recuerda agregar un cliente
  const tourOpened = Help.maybeStartTour();
  if (!tourOpened && !Clients.all().length) {
    Utils.toast('Agrega tu primer cliente para comenzar', 'info');
  }
});
