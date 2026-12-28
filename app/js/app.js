// ============================================================
// DEFENSORÃA ESCOLAR PRO - Controlador Principal de la App
// CodificaciÃ³n UTF-8 | PWA Offline | Venezuela
// ============================================================

(function() {
  'use strict';

  /* =========================================================
     ESTADO GLOBAL DE LA APP
     ========================================================= */
  const Estado = {
    pantallaActual: 'inicio',
    expedienteActual: null,
    actaActual: null,
    modoEdicionActa: false,
    chatHistorial: [],
    filtroEstado: 'Todos',
    filtroTexto: '',
    filtroArchivo: '',
    carpetaAbiertaCedula: null,
    respaldoPendiente: null,
  };

  /* =========================================================
     UTILIDADES DOM
     ========================================================= */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function escaparHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mostrarSnackbar(mensaje, tipo = 'normal', duracion = 3000) {
    const sb = $('#snackbar');
    if (!sb) return;
    sb.textContent = '';
    sb.className = 'visible';
    if (tipo !== 'normal') sb.classList.add(tipo);

    // Iconos por tipo
    const iconos = { exito: 'âœ… ', error: 'âŒ ', info: 'â„¹ï¸ ', normal: '' };
    sb.textContent = (iconos[tipo] || '') + mensaje;

    clearTimeout(sb._timer);
    sb._timer = setTimeout(() => {
      sb.className = '';
    }, duracion);
  }

  function formatearMarkdown(texto) {
    const seguro = escaparHTML(String(texto || '')).replace(/\r\n/g, '\n');
    return seguro
      .replace(/^---+$/gm, '<hr class="chat-md-hr">')
      .replace(/^#{2,4}\s+(.+)$/gm, '<div class="chat-md-h">$1</div>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*([^*\n]+?)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^\s{0,4}[â€¢*-]\s+(.+)$/gm, '<div class="chat-md-item"><span class="chat-md-dot">â€¢</span><span>$1</span></div>')
      .replace(/^\s{0,4}(\d+[.)])\s+(.+)$/gm, '<div class="chat-md-item"><span class="chat-md-num">$1</span><span>$2</span></div>')
      .replace(/\n{2,}/g, '<br><br>')
      .replace(/\n/g, '<br>')
      .replace(/(<\/div>|<hr class="chat-md-hr">)<br>/g, '$1');
  }

  /* =========================================================
     REGISTRO DEL SERVICE WORKER
     ========================================================= */
  function registrarServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {
        // Silencioso en entorno local sin servidor
      });
    }
  }

  /* =========================================================
     DETECCIÃ“N ONLINE / OFFLINE Y BASE LEGAL LOCAL
     ========================================================= */
  const EstadoRed = {
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    fuenteLegal: 'todas',
  };

  function obtenerHtmlBannerRed() {
    const online = EstadoRed.online;
    const stats = window.BaseLegal ? window.BaseLegal.resumenEstadisticas() : null;
    const detalleBase = stats
      ? `Base Legal Offline (${stats.totalRegistros} guÃ­as Â· ${stats.pesoLocalKB} KB)`
      : 'Base Legal Offline activa';

    return `
<div class="estado-red-banner ${online ? 'online' : 'offline'}">
  <div>
    <strong>${online ? 'ðŸŸ¢ Conectado a Internet' : 'ðŸŸ  Modo Sin Internet (Offline)'}</strong>
    <div style="font-size:0.76rem;opacity:0.88;margin-top:2px;">${escaparHTML(detalleBase)} Â· 100% operativa sin red</div>
  </div>
  <button class="btn btn-sm" style="width:auto;background:var(--color-primario);color:#fff;flex-shrink:0;" onclick="UI.abrirBibliotecaLegal()">ðŸ“š Base Legal</button>
</div>`;
  }

  function actualizarIndicadorConexion(notificar = false) {
    const estaOnline = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
    const cambio = EstadoRed.online !== estaOnline;
    EstadoRed.online = estaOnline;
    document.documentElement.dataset.conexion = estaOnline ? 'online' : 'offline';

    const badge = $('#badge-conexion');
    if (badge) {
      badge.className = `badge-conexion ${estaOnline ? 'online' : 'offline'}`;
      badge.textContent = estaOnline ? 'ðŸŸ¢ Online' : 'ðŸŸ  Offline';
      badge.title = estaOnline
        ? 'ConexiÃ³n activa Â· CachÃ© offline sincronizada'
        : 'Sin conexiÃ³n a internet Â· Base legal LOPNNA/LOE/RedacciÃ³n y Actas disponibles offline';
    }

    const bannerInicio = $('#inicio-estado-red');
    if (bannerInicio) {
      bannerInicio.innerHTML = obtenerHtmlBannerRed();
    }

    const perfilRed = $('#perfil-estado-red');
    if (perfilRed) {
      perfilRed.innerHTML = estaOnline
        ? '<span style="color:#059669;font-weight:700;">ðŸŸ¢ Online (ConexiÃ³n disponible)</span>'
        : '<span style="color:#d97706;font-weight:700;">ðŸŸ  Offline (Trabajando sin internet)</span>';
    }

    if (notificar && cambio) {
      mostrarSnackbar(
        estaOnline
          ? 'ðŸŸ¢ ConexiÃ³n a internet restablecida.'
          : 'ðŸŸ  Sin internet: Modo Offline activo (Actas y Base Legal disponibles).'
      );
    }

    if (typeof actualizarEstadoChatBadge === 'function') {
      actualizarEstadoChatBadge();
    }
  }

  function inicializarDeteccionRed() {
    actualizarIndicadorConexion(false);
    window.addEventListener('online', () => actualizarIndicadorConexion(true));
    window.addEventListener('offline', () => actualizarIndicadorConexion(true));
  }

  /* =========================================================
     INICIALIZACIÃ“N
     ========================================================= */
  function inicializar() {
    inicializarDeteccionRed();
    registrarServiceWorker();
    verificarEstadoApp();
  }

  function verificarEstadoApp() {
    const estado = Licencias.verificar();

    // Ocultar app principal primero
    const appEl = $('#app-principal');
    if (appEl) appEl.style.display = 'none';

    switch (estado) {
      case 'sin_activar':
        mostrarPantallaActivacion();
        break;
      case 'reloj_atrasado':
        mostrarPantallaBloqueada('reloj');
        break;
      case 'vencida':
        mostrarPantallaBloqueada('vencida');
        break;
      case 'ok': {
        $('#pantalla-activacion').style.display = 'none';
        $('#pantalla-bloqueada').style.display = 'none';
        if (!DB.Config.estaConfigurado()) {
          mostrarAppPrincipal();
          setTimeout(() => mostrarConfigInstitucional(true), 300);
        } else {
          mostrarAppPrincipal();
        }
        break;
      }
    }
  }

  /* =========================================================
     PANTALLA DE ACTIVACIÃ“N
     ========================================================= */
  function mostrarPantallaActivacion() {
    const el = $('#pantalla-activacion');
    if (el) el.style.display = 'flex';
  }

  function ocultarPantallaActivacion() {
    const el = $('#pantalla-activacion');
    if (el) el.style.display = 'none';
  }

  function manejarActivacion() {
    const input = $('#input-codigo-activacion');
    const msgError = $('#msg-error-activacion');
    if (!input) return;

    const codigo = input.value.trim();
    if (!codigo) {
      mostrarErrorActivacion('Por favor ingresa un cÃ³digo de activaciÃ³n.');
      return;
    }

    const resultado = Licencias.activar(codigo);
    if (resultado.ok) {
      ocultarPantallaActivacion();
      mostrarSnackbar(
        resultado.tipo === 'prueba'
          ? 'âœ¨ PerÃ­odo de prueba de 7 dÃ­as activado'
          : 'ðŸŽ‰ Licencia Anual activada. Â¡Bienvenido(a)!',
        'exito', 4000
      );
      verificarEstadoApp();
    } else {
      mostrarErrorActivacion(resultado.mensaje);
      input.classList.add('error-shake');
      setTimeout(() => input.classList.remove('error-shake'), 500);
    }
  }

  function mostrarErrorActivacion(msg) {
    const el = $('#msg-error-activacion');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
  }

  /* =========================================================
     PANTALLA BLOQUEADA (VENCIDA / RELOJ)
     ========================================================= */
  function mostrarPantallaBloqueada(motivo) {
    const el = $('#pantalla-bloqueada');
    if (!el) return;

    const titulo = el.querySelector('.bloqueada-titulo');
    const mensaje = el.querySelector('.bloqueada-mensaje');

    if (motivo === 'reloj') {
      if (titulo) titulo.textContent = 'âš ï¸ Fecha del Dispositivo Incorrecta';
      if (mensaje) mensaje.innerHTML = 'Se ha detectado un cambio irregular en la fecha del dispositivo.<br><br><strong>Corrige la fecha y hora de tu telÃ©fono</strong> a la fecha actual y vuelve a abrir la aplicaciÃ³n, o comunÃ­cate con el desarrollador.';
    } else {
      const info = Licencias.obtenerInfo();
      const esPrueba = info.tipo === 'prueba';
      if (titulo) titulo.textContent = esPrueba ? 'â° PerÃ­odo de Prueba Vencido' : 'ðŸ“… Licencia Vencida';
      if (mensaje) mensaje.innerHTML = esPrueba
        ? `Tu perÃ­odo de prueba gratuita de <strong>7 dÃ­as</strong> ha vencido.<br><br>Para continuar usando DefensorÃ­a Escolar Pro, adquiere tu <strong>Licencia Anual</strong>.`
        : `Tu licencia anual venciÃ³ el <strong>${Licencias.formatearFecha(info.fin)}</strong>.<br><br>Renueva tu licencia para seguir protegiendo los derechos de tus estudiantes.`;
    }

    el.style.display = motivo === 'reloj' ? 'flex' : 'flex';
  }

  function manejarRenovacion() {
    const input = $('#input-codigo-renovacion');
    if (!input) return;
    const resultado = Licencias.activar(input.value.trim());
    if (resultado.ok) {
      $('#pantalla-bloqueada').style.display = 'none';
      mostrarSnackbar('ðŸŽ‰ Licencia renovada exitosamente.', 'exito', 4000);
      verificarEstadoApp();
    } else {
      mostrarSnackbar(resultado.mensaje, 'error');
    }
  }

  /* =========================================================
     APP PRINCIPAL
     ========================================================= */
  function ocultarTodasLasPantallasEspeciales() {
    ['#pantalla-activacion', '#pantalla-bloqueada'].forEach(id => {
      const el = $(id);
      if (el) el.style.display = 'none';
    });
  }

  function mostrarAppPrincipal() {
    $('#app-principal').style.display = 'block';
    actualizarBannerPrueba();
    actualizarHeader();
    renderizarInicio();
    navegarA('inicio');
  }

  /* =========================================================
     BANNER DE PRUEBA
     ========================================================= */
  function actualizarBannerPrueba() {
    const banner = $('#banner-prueba');
    const header = $('#header-principal');
    const contenido = $('#contenido-principal');
    const info = Licencias.obtenerInfo();

    if (info.tipo === 'prueba') {
      const dias = Licencias.diasRestantes();
      banner.style.display = 'flex';
      banner.querySelector('.banner-texto').textContent =
        `VersiÃ³n de Prueba â€” ${dias} dÃ­a${dias !== 1 ? 's' : ''} restante${dias !== 1 ? 's' : ''}`;
      header.classList.add('con-banner');
      contenido.classList.add('con-banner');
    } else {
      banner.style.display = 'none';
      header.classList.remove('con-banner');
      contenido.classList.remove('con-banner');
    }
  }

  /* =========================================================
     HEADER
     ========================================================= */
  function actualizarHeader() {
    const cfg = DB.Config.obtener();
    const escudoEl = $('#header-escudo');
    const instEl = $('#header-institucion');

    if (cfg.escudo) {
      escudoEl.src = cfg.escudo;
      escudoEl.style.display = 'block';
    } else {
      escudoEl.style.display = 'none';
    }

    if (instEl) {
      instEl.textContent = cfg.nombre || 'Sin configurar';
    }
  }

  /* =========================================================
     NAVEGACIÃ“N INFERIOR
     ========================================================= */
  function navegarA(pantalla, opciones = {}) {
    if (pantalla === 'actas' && !opciones.mantenerExpediente) {
      Estado.expedienteActual = null;
    }
    if (pantalla === 'expedientes' && !opciones.mantenerFiltros) {
      Estado.filtroEstado = 'Todos';
      Estado.filtroTexto = '';
    }

    // Desactivar todos los items
    $$('.nav-item').forEach(el => el.classList.remove('activo'));
    $$('.pantalla').forEach(el => el.classList.remove('activa'));

    // Activar pantalla seleccionada
    const pantallaEl = $(`#pantalla-${pantalla}`);
    if (pantallaEl) pantallaEl.classList.add('activa');

    // Activar nav item
    const navItem = $(`.nav-item[data-pantalla="${pantalla}"]`);
    if (navItem) navItem.classList.add('activo');

    Estado.pantallaActual = pantalla;

    // Renderizar contenido dinÃ¡mico
    switch (pantalla) {
      case 'inicio':      renderizarInicio();             break;
      case 'expedientes': renderizarExpedientes();        break;
      case 'archivo':     renderizarArchivoExpedientes(); break;
      case 'actas':       renderizarMenuActas();          break;
      case 'chatbot':     renderizarChatbot();            break;
      case 'perfil':      renderizarPerfil();             break;
    }

    // Scroll al tope
    window.scrollTo(0, 0);
  }

  function irAExpedientesEstado(estado) {
    Estado.filtroEstado = estado || 'Todos';
    Estado.filtroTexto = '';
    navegarA('expedientes', { mantenerFiltros: true });
  }

  /* =========================================================
     PANTALLA: INICIO / DASHBOARD
     ========================================================= */
  function renderizarInicio() {
    const cfg = DB.Config.obtener();
    const stats = DB.Expedientes.obtenerEstadisticas();
    const licInfo = Licencias.obtenerInfo();
    const diasRestantes = Licencias.diasRestantes();

    const container = $('#pantalla-inicio');
    if (!container) return;

    container.innerHTML = `
<div class="dashboard-bienvenida">
  <img src="./icons/logo_defensoria.png" alt="DefensorÃ­a Escolar Pro" class="portada-logo" onerror="this.onerror=null;this.src='./icons/logo_defensoria.jpeg'">
  <div class="dashboard-bienvenida-texto">
    <h2>Buenos dÃ­as, Defensor(a) ðŸ‘‹</h2>
    <p>${escaparHTML(cfg.defensorNombre || 'Configura tu perfil')}</p>
    <p style="margin-top:6px;font-size:0.78rem;opacity:0.85;">
      ${escaparHTML(cfg.nombre || 'InstituciÃ³n sin configurar')}${cfg.estado ? ' Â· ' + escaparHTML(cfg.estado) : ''}
    </p>
  </div>
</div>

<div id="inicio-estado-red">${obtenerHtmlBannerRed()}</div>

<div class="stats-grid">
  <div class="stat-card abiertos" onclick="UI.irAExpedientesEstado('Abierto')">
    <div class="stat-numero">${stats.abiertos}</div>
    <div class="stat-label">Abiertos</div>
  </div>
  <div class="stat-card seguimiento" onclick="UI.irAExpedientesEstado('En Seguimiento')">
    <div class="stat-numero">${stats.seguimiento}</div>
    <div class="stat-label">En seguimiento</div>
  </div>
  <div class="stat-card remitidos" onclick="UI.irAExpedientesEstado('Remitido')">
    <div class="stat-numero">${stats.remitidos}</div>
    <div class="stat-label">Remitidos</div>
  </div>
  <div class="stat-card cerrados" onclick="UI.irAExpedientesEstado('Cerrado')">
    <div class="stat-numero">${stats.cerrados}</div>
    <div class="stat-label">Cerrados</div>
  </div>
</div>

<h3 style="font-size:0.82rem;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:var(--color-texto-claro);margin-bottom:12px;">Acciones RÃ¡pidas</h3>
<div class="acciones-rapidas">
  <div class="accion-rapida" onclick="UI.nuevoExpediente()">
    <div class="icono">ðŸ“‚</div>
    <div class="texto">Nuevo Expediente</div>
  </div>
  <div class="accion-rapida" onclick="UI.navegarA('archivo')">
    <div class="icono">ðŸ—‚ï¸</div>
    <div class="texto">Archivo por CÃ©dula</div>
  </div>
  <div class="accion-rapida" onclick="UI.navegarA('actas')">
    <div class="icono">ðŸ“„</div>
    <div class="texto">Generar Acta</div>
  </div>
  <div class="accion-rapida" onclick="UI.navegarA('chatbot')">
    <div class="icono">ðŸ¤–</div>
    <div class="texto">Asistente Legal</div>
  </div>
</div>
<button class="btn btn-outline mb-16" onclick="UI.mostrarConfigInstitucional(false)" style="font-size:0.85rem;">âš™ï¸ ConfiguraciÃ³n Institucional</button>

${stats.total > 0 ? `
<h3 style="font-size:0.82rem;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:var(--color-texto-claro);margin-bottom:12px;">Ãšltimos Expedientes</h3>
${DB.Expedientes.listar().slice(0, 3).map(e => expedienteItemHTML(e)).join('')}
<button class="btn btn-outline mt-12" onclick="UI.navegarA('expedientes')" style="font-size:0.85rem;">Ver todos los expedientes â†’</button>
` : `
<div class="estado-vacio" style="padding:28px 0;">
  <span class="vacio-icono">ðŸ“‹</span>
  <div class="vacio-titulo">Sin expedientes registrados</div>
  <div class="vacio-desc">Comienza registrando el primer caso de un estudiante.</div>
  <button class="btn btn-primario" style="max-width:280px;margin:0 auto;" onclick="UI.nuevoExpediente()">+ Nuevo Expediente</button>
</div>
`}

<div style="margin-top:16px;padding:12px 16px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
  <div style="font-size:0.75rem;color:var(--color-texto-claro);font-weight:600;">LICENCIA ACTIVA</div>
  <div style="font-size:0.88rem;font-weight:700;color:var(--color-texto);margin-top:2px;">
    ${licInfo.tipo === 'prueba' ? 'ðŸ• PerÃ­odo de Prueba' : 'âœ… Licencia Anual'} 
    â€” ${diasRestantes} dÃ­a${diasRestantes !== 1 ? 's' : ''} restante${diasRestantes !== 1 ? 's' : ''}
  </div>
</div>`;
  }

  /* =========================================================
     PANTALLA: EXPEDIENTES
     ========================================================= */
  function obtenerExpedientesFiltrados() {
    let lista = Estado.filtroTexto
      ? DB.Expedientes.buscar(Estado.filtroTexto)
      : DB.Expedientes.listar();
    if (Estado.filtroEstado && Estado.filtroEstado !== 'Todos') {
      lista = lista.filter(e => e.estado === Estado.filtroEstado);
    }
    return lista;
  }

  function renderizarListaExpedientes() {
    const container = $('#lista-expedientes');
    if (!container) return;
    const expedientes = obtenerExpedientesFiltrados();
    if (expedientes.length > 0) {
      container.innerHTML = expedientes.map(e => expedienteItemHTML(e)).join('');
    } else if (Estado.filtroTexto || (Estado.filtroEstado && Estado.filtroEstado !== 'Todos')) {
      container.innerHTML = `<div class="estado-vacio" style="padding:28px 0;"><span class="vacio-icono">ðŸ“‹</span><div class="vacio-titulo">Sin expedientes que coincidan</div><div class="vacio-desc">Prueba cambiando el filtro o el tÃ©rmino de bÃºsqueda.</div></div>`;
    } else {
      container.innerHTML = `<div class="estado-vacio">
        <span class="vacio-icono">ðŸ“‚</span>
        <div class="vacio-titulo">No hay expedientes</div>
        <div class="vacio-desc">Registra el primer caso haciendo clic en "Nuevo".</div>
      </div>`;
    }
  }

  function renderizarExpedientes() {
    const container = $('#pantalla-expedientes');
    if (!container) return;

    container.innerHTML = `
<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
  <h2 style="font-size:1.1rem;font-weight:800;color:var(--color-primario);">Expedientes</h2>
  <button class="btn btn-primario btn-sm" onclick="UI.nuevoExpediente()">+ Nuevo</button>
</div>

<div class="barra-busqueda">
  <span class="icono-buscar">ðŸ”</span>
  <input type="text" placeholder="Buscar por nombre, grado o cÃ©dula..." id="input-busqueda-exp" value="${escaparHTML(Estado.filtroTexto)}" oninput="UI.filtrarExpedientes(this.value)">
</div>

<div style="display:flex;gap:8px;margin-bottom:16px;overflow-x:auto;padding-bottom:4px;">
  ${['Todos','Abierto','En Seguimiento','Remitido','Cerrado'].map((estado) =>
    `<button class="sugerencia-chip ${Estado.filtroEstado === estado ? 'activo' : ''}" onclick="UI.filtrarPorEstado('${estado}', this)">${estado}</button>`
  ).join('')}
</div>

<div id="lista-expedientes"></div>`;
    renderizarListaExpedientes();
  }

  function expedienteItemHTML(exp) {
    const badgeClases = {
      'Abierto': 'badge-abierto',
      'En Seguimiento': 'badge-seguimiento',
      'Remitido': 'badge-remitido',
      'Cerrado': 'badge-cerrado',
    };
    const iniciales = (exp.nombreEstudiante || 'NN').split(' ').slice(0, 2).map(n => n[0] || '').join('').toUpperCase();
    const fecha = DB.formatearFechaCorta(exp.fechaApertura);
    const edadTexto = exp.edadEstudiante ? ` Â· ${exp.edadEstudiante} aÃ±os` : '';

    return `
<div class="expediente-item" onclick="UI.verExpediente('${exp.id}')">
  <div class="expediente-avatar">${iniciales}</div>
  <div class="expediente-info">
    <div class="expediente-nombre">${escaparHTML(exp.nombreEstudiante || 'Sin nombre')}</div>
    <div class="expediente-detalle">${exp.cedulaEstudiante ? escaparHTML(exp.cedulaEstudiante) + ' Â· ' : ''}${escaparHTML(exp.gradoSeccion || 'â€”')}${edadTexto}</div>
    <div class="expediente-detalle" style="margin-top:2px;font-style:italic;">${escaparHTML((exp.motivo || '').substring(0, 60))}${exp.motivo && exp.motivo.length > 60 ? '...' : ''}</div>
  </div>
  <div class="expediente-meta">
    <span class="badge ${badgeClases[exp.estado] || 'badge-abierto'}">${escaparHTML(exp.estado)}</span>
    <span class="expediente-fecha">${fecha}</span>
    ${exp.bitacora && exp.bitacora.length > 0 ? `<span style="font-size:0.7rem;color:var(--color-texto-claro);">ðŸ“ ${exp.bitacora.length} nota${exp.bitacora.length>1?'s':''}</span>` : ''}
  </div>
</div>`;
  }

  /* =========================================================
     MODAL: NUEVO EXPEDIENTE
     ========================================================= */
  function nuevoExpediente() {
    const modal = $('#modal-nuevo-expediente');
    if (modal) {
      abrirModal('modal-nuevo-expediente');
      return;
    }
    crearYMostrarModalExpediente(null);
  }

  function crearYMostrarModalExpediente(expediente) {
    const existente = $('#modal-nuevo-expediente');
    if (existente) existente.remove();

    const esEdicion = !!expediente;
    const html = `
<div id="modal-nuevo-expediente" class="modal-overlay" onclick="if(event.target===this)cerrarModal('modal-nuevo-expediente')">
  <div class="modal-contenido">
    <div class="modal-handle"></div>
    <button class="modal-cerrar" onclick="cerrarModal('modal-nuevo-expediente')">âœ•</button>
    <div class="modal-titulo">ðŸ“‚ ${esEdicion ? 'Editar' : 'Nuevo'} Expediente</div>

    <div class="form-grupo">
      <label class="form-label">Nombre del Estudiante <span class="requerido">*</span></label>
      <input class="form-control" id="exp-nombre" placeholder="Nombre y apellidos completos" value="${esEdicion ? escaparHTML(expediente.nombreEstudiante) : ''}">
    </div>
    <div class="form-fila">
      <div class="form-grupo">
        <label class="form-label">Edad (aÃ±os) <span class="requerido">*</span></label>
        <input class="form-control" id="exp-edad" type="number" min="3" max="20" placeholder="Ej: 13" value="${esEdicion ? escaparHTML(expediente.edadEstudiante) : ''}">
      </div>
      <div class="form-grupo">
        <label class="form-label">CÃ©dula / ID</label>
        <input class="form-control" id="exp-cedula" placeholder="V-00000000" value="${esEdicion ? escaparHTML(expediente.cedulaEstudiante) : ''}">
      </div>
    </div>
    <div class="form-grupo">
      <label class="form-label">Grado y SecciÃ³n <span class="requerido">*</span></label>
      <input class="form-control" id="exp-grado" placeholder="Ej: 3er AÃ±o, SecciÃ³n A" value="${esEdicion ? escaparHTML(expediente.gradoSeccion) : ''}">
    </div>

    <div class="separador"></div>
    <p style="font-size:0.8rem;font-weight:700;color:var(--color-texto-claro);text-transform:uppercase;margin-bottom:12px;">Representante Legal</p>

    <div class="form-grupo">
      <label class="form-label">Nombre del Representante <span class="requerido">*</span></label>
      <input class="form-control" id="exp-rep-nombre" placeholder="Nombre y apellidos" value="${esEdicion ? escaparHTML(expediente.nombreRepresentante) : ''}">
    </div>
    <div class="form-fila">
      <div class="form-grupo">
        <label class="form-label">C.I. Representante</label>
        <input class="form-control" id="exp-rep-cedula" placeholder="V-00000000" value="${esEdicion ? escaparHTML(expediente.cedulaRepresentante) : ''}">
      </div>
      <div class="form-grupo">
        <label class="form-label">TelÃ©fono</label>
        <input class="form-control" id="exp-rep-tel" type="tel" placeholder="04xx-0000000" value="${esEdicion ? escaparHTML(expediente.telefonoRepresentante) : ''}">
      </div>
    </div>

    <div class="separador"></div>
    <div class="form-grupo">
      <label class="form-label">Motivo / SituaciÃ³n <span class="requerido">*</span></label>
      <input class="form-control" id="exp-motivo" placeholder="Ej: Acoso escolar, inasistencia reiterada..." value="${esEdicion ? escaparHTML(expediente.motivo) : ''}">
    </div>
    <div class="form-grupo">
      <label class="form-label">DescripciÃ³n Detallada</label>
      <textarea class="form-control" id="exp-descripcion" rows="4" placeholder="Describe los hechos de forma objetiva...">${esEdicion ? escaparHTML(expediente.descripcion) : ''}</textarea>
    </div>

    ${esEdicion ? `
    <div class="form-grupo">
      <label class="form-label">Estado del Caso</label>
      <select class="form-control" id="exp-estado">
        ${['Abierto','En Seguimiento','Remitido','Cerrado'].map(e =>
          `<option value="${e}" ${expediente.estado === e ? 'selected' : ''}>${e}</option>`
        ).join('')}
      </select>
    </div>` : ''}

    <button class="btn btn-primario mt-16" onclick="UI.guardarExpediente(${esEdicion ? `'${expediente.id}'` : 'null'})">
      ${esEdicion ? 'ðŸ’¾ Guardar Cambios' : 'ðŸ“‚ Crear Expediente'}
    </button>
  </div>
</div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => abrirModal('modal-nuevo-expediente'), 50);
  }

  function guardarExpediente(id) {
    const datos = {
      nombreEstudiante:    $('#exp-nombre')?.value.trim() || '',
      edadEstudiante:      $('#exp-edad')?.value.trim() || '',
      cedulaEstudiante:    $('#exp-cedula')?.value.trim() || '',
      gradoSeccion:        $('#exp-grado')?.value.trim() || '',
      nombreRepresentante: $('#exp-rep-nombre')?.value.trim() || '',
      cedulaRepresentante: $('#exp-rep-cedula')?.value.trim() || '',
      telefonoRepresentante: $('#exp-rep-tel')?.value.trim() || '',
      motivo:              $('#exp-motivo')?.value.trim() || '',
      descripcion:         $('#exp-descripcion')?.value.trim() || '',
    };

    if (!datos.nombreEstudiante || !datos.gradoSeccion || !datos.motivo) {
      mostrarSnackbar('Completa los campos obligatorios (*).', 'error');
      return;
    }

    if (id) {
      const estadoEl = $('#exp-estado');
      if (estadoEl) datos.estado = estadoEl.value;
      DB.Expedientes.actualizar(id, datos);
      mostrarSnackbar('Expediente actualizado.', 'exito');
      cerrarModal('modal-nuevo-expediente');
      renderizarInicio();
      renderizarExpedientes();
    } else {
      const nuevo = DB.Expedientes.crear(datos);
      mostrarSnackbar('Expediente creado.', 'exito');
      cerrarModal('modal-nuevo-expediente');
      renderizarInicio();
      renderizarExpedientes();
      setTimeout(() => verExpediente(nuevo.id), 300);
    }
  }

  /* =========================================================
     VER EXPEDIENTE (Detalle + BitÃ¡cora)
     ========================================================= */
  function verExpediente(id) {
    const exp = DB.Expedientes.obtener(id);
    if (!exp) return;
    Estado.expedienteActual = id;

    const badgeClases = {
      'Abierto': 'badge-abierto',
      'En Seguimiento': 'badge-seguimiento',
      'Remitido': 'badge-remitido',
      'Cerrado': 'badge-cerrado',
    };

    const modalId = 'modal-expediente-detalle';
    const existente = $(`#${modalId}`);
    if (existente) existente.remove();

    const edad = parseInt(exp.edadEstudiante || '0', 10);
    const alertaEdad = edad > 0 ? (edad < 14
      ? `<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:0.82rem;"><strong>âš–ï¸ Menor de 14 aÃ±os:</strong> RemisiÃ³n exclusiva al CPNNA (Art. 532 LOPNNA)</div>`
      : `<div style="background:#fee2e2;border:1px solid #fca5a5;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:0.82rem;"><strong>âš–ï¸ 14 aÃ±os o mÃ¡s:</strong> Puede aplicar Sistema Penal del Adolescente (Arts. 531-533 LOPNNA) â†’ CPNNA + FiscalÃ­a</div>`
    ) : '';

    const bitacoraHTML = exp.bitacora && exp.bitacora.length > 0
      ? exp.bitacora.map(b => `
<div class="bitacora-item">
  <div class="bitacora-punto"></div>
  <div class="bitacora-fecha">${DB.formatearFecha(b.fecha)} Â· ${b.tipo || 'nota'}</div>
  <div class="bitacora-texto">${b.texto}</div>
</div>`).join('')
      : '<p style="font-size:0.85rem;color:var(--color-texto-claro);text-align:center;padding:16px 0;">Sin entradas en la bitÃ¡cora.</p>';

    const html = `
<div id="${modalId}" class="modal-overlay" onclick="if(event.target===this)UI.cerrarDetalleExpediente()">
  <div class="modal-contenido" style="max-height:95vh;">
    <div class="modal-handle"></div>
    <button class="modal-cerrar" onclick="UI.cerrarDetalleExpediente()">âœ•</button>
    <div class="modal-titulo">ðŸ“‚ Expediente</div>

    <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:16px;">
      <div class="expediente-avatar" style="width:56px;height:56px;font-size:1.3rem;">${escaparHTML((exp.nombreEstudiante||'NN').split(' ').slice(0,2).map(n=>n[0]||'').join('').toUpperCase())}</div>
      <div>
        <div style="font-size:1.05rem;font-weight:800;color:var(--color-primario);">${escaparHTML(exp.nombreEstudiante)}</div>
        <div style="font-size:0.85rem;color:var(--color-texto-claro);">${escaparHTML(exp.gradoSeccion)} Â· ${exp.edadEstudiante ? escaparHTML(exp.edadEstudiante) + ' aÃ±os' : 'â€”'}</div>
        <span id="modal-exp-badge" class="badge ${badgeClases[exp.estado] || 'badge-abierto'}" style="margin-top:4px;display:inline-flex;">${escaparHTML(exp.estado)}</span>
      </div>
    </div>

    ${alertaEdad}

    <div class="tarjeta" style="margin-bottom:12px;">
      <div class="tarjeta-titulo"><span class="icono">â„¹ï¸</span> Datos del Caso</div>
      <div style="font-size:0.85rem;line-height:1.8;">
        <strong>Motivo:</strong> ${exp.motivo || 'â€”'}<br>
        <strong>DescripciÃ³n:</strong> ${exp.descripcion || 'â€”'}<br>
        <strong>Apertura:</strong> ${DB.formatearFecha(exp.fechaApertura)}<br>
        <strong>Representante:</strong> ${exp.nombreRepresentante || 'â€”'} ${exp.telefonoRepresentante ? 'Â· Tel: ' + exp.telefonoRepresentante : ''}
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;">
      <button class="btn btn-outline btn-sm" onclick="UI.editarExpediente('${exp.id}')">âœï¸ Editar</button>
      <button class="btn btn-outline btn-sm" onclick="UI.generarActaDesdeExpediente('${exp.id}')">ðŸ“„ Generar Acta</button>
    </div>

    <div class="tarjeta" style="margin-bottom:12px;">
      <div class="tarjeta-titulo"><span class="icono">ðŸ“</span> BitÃ¡cora de Seguimiento</div>
      <div class="form-grupo">
        <select class="form-control" id="tipo-entrada-bitacora" style="margin-bottom:8px;">
          <option value="nota">ðŸ“ Nota</option>
          <option value="entrevista">ðŸ—£ï¸ Entrevista</option>
          <option value="acuerdo">ðŸ¤ Acuerdo</option>
          <option value="remision">ðŸ“¨ RemisiÃ³n</option>
        </select>
        <textarea class="form-control" id="texto-entrada-bitacora" rows="3" placeholder="Describe lo ocurrido, acuerdos, seguimiento..."></textarea>
        <button class="btn btn-primario mt-8" onclick="UI.agregarBitacora('${exp.id}')">+ Agregar Entrada</button>
      </div>
      <div id="bitacora-lista" style="margin-top:16px;">
        ${bitacoraHTML}
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
      <label style="font-size:0.8rem;font-weight:700;color:var(--color-texto-claro);display:flex;align-items:center;gap:6px;">
        Estado:
        <select class="form-control" id="cambiar-estado-exp" onchange="UI.cambiarEstadoExpediente('${exp.id}',this.value)" style="font-size:0.82rem;padding:6px 10px;">
          ${['Abierto','En Seguimiento','Remitido','Cerrado'].map(e =>
            `<option value="${e}" ${exp.estado===e?'selected':''}>${e}</option>`
          ).join('')}
        </select>
      </label>
      <button class="btn btn-peligro btn-sm" onclick="UI.eliminarExpediente('${exp.id}')">ðŸ—‘ï¸ Eliminar</button>
    </div>
  </div>
</div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => abrirModal(modalId), 50);
  }

  function agregarBitacora(expedienteId) {
    const tipo  = $('#tipo-entrada-bitacora')?.value || 'nota';
    const texto = $('#texto-entrada-bitacora')?.value.trim() || '';
    if (!texto) { mostrarSnackbar('Escribe algo para agregar.', 'error'); return; }

    const cfg = DB.Config.obtener();
    DB.Expedientes.agregarBitacora(expedienteId, { tipo, texto, autor: cfg.defensorNombre });
    mostrarSnackbar('Entrada agregada a la bitÃ¡cora.', 'exito');

    // Actualizar lista bitÃ¡cora en el modal
    const exp = DB.Expedientes.obtener(expedienteId);
    const listaEl = $('#bitacora-lista');
    if (listaEl && exp) {
      listaEl.innerHTML = exp.bitacora.map(b => `
<div class="bitacora-item">
  <div class="bitacora-punto"></div>
  <div class="bitacora-fecha">${DB.formatearFecha(b.fecha)} Â· ${b.tipo}</div>
  <div class="bitacora-texto">${b.texto}</div>
</div>`).join('');
    }
    $('#texto-entrada-bitacora').value = '';
  }

  function cerrarDetalleExpediente() {
    Estado.expedienteActual = null;
    cerrarModal('modal-expediente-detalle');
  }

  function cambiarEstadoExpediente(id, estado) {
    DB.Expedientes.actualizar(id, { estado });
    const badgeEl = $('#modal-exp-badge');
    if (badgeEl) {
      const badgeClases = {
        'Abierto': 'badge-abierto',
        'En Seguimiento': 'badge-seguimiento',
        'Remitido': 'badge-remitido',
        'Cerrado': 'badge-cerrado',
      };
      badgeEl.className = `badge ${badgeClases[estado] || 'badge-abierto'}`;
      badgeEl.textContent = estado;
    }
    renderizarInicio();
    renderizarListaExpedientes();
    mostrarSnackbar(`Estado cambiado a: ${estado}`, 'exito');
  }

  function editarExpediente(id) {
    cerrarModal('modal-expediente-detalle');
    const exp = DB.Expedientes.obtener(id);
    if (exp) setTimeout(() => crearYMostrarModalExpediente(exp), 300);
  }

  function eliminarExpediente(id) {
    if (!confirm('Â¿EstÃ¡s seguro de que deseas eliminar este expediente? Esta acciÃ³n no se puede deshacer.')) return;
    DB.Expedientes.eliminar(id);
    Estado.expedienteActual = null;
    cerrarModal('modal-expediente-detalle');
    mostrarSnackbar('Expediente eliminado.', 'info');
    renderizarInicio();
    renderizarExpedientes();
  }

  function filtrarExpedientes(termino) {
    Estado.filtroTexto = termino || '';
    renderizarListaExpedientes();
  }

  function filtrarPorEstado(estado, btn) {
    Estado.filtroEstado = estado || 'Todos';
    $$('#pantalla-expedientes .sugerencia-chip').forEach(el => el.classList.remove('activo'));
    if (btn) btn.classList.add('activo');
    renderizarListaExpedientes();
  }

  /* =========================================================
     PANTALLA: ARCHIVO DE EXPEDIENTES POR CÃ‰DULA
     ========================================================= */
  function renderizarArchivoExpedientes() {
    const container = $('#pantalla-archivo');
    if (!container) return;

    container.innerHTML = `
<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
  <div>
    <h2 style="font-size:1.1rem;font-weight:800;color:var(--color-primario);">ðŸ—‚ï¸ Archivo de Expedientes</h2>
    <p style="font-size:0.78rem;color:var(--color-texto-claro);">Carpetas organizadas por CÃ©dula del Estudiante</p>
  </div>
</div>

<div class="respaldo-barra">
  <button class="btn btn-outline btn-sm" onclick="UI.exportarRespaldoExpedientes()" style="width:100%;">ðŸ’¾ Exportar Respaldo</button>
  <button class="btn btn-outline btn-sm" onclick="UI.abrirImportarRespaldo()" style="width:100%;">ðŸ“¥ Importar Respaldo</button>
</div>

<div class="barra-busqueda">
  <span class="icono-buscar">ðŸ”</span>
  <input type="text" placeholder="Buscar por cÃ©dula o nombre del estudiante..." id="input-busqueda-archivo" value="${escaparHTML(Estado.filtroArchivo)}" oninput="UI.filtrarArchivo(this.value)">
</div>

<div id="archivo-resumen" style="font-size:0.76rem;font-weight:700;color:var(--color-texto-claro);margin-bottom:12px;"></div>
<div id="lista-carpetas-archivo"></div>`;

    renderizarListaArchivo();
  }

  function filtrarArchivo(texto) {
    Estado.filtroArchivo = texto || '';
    renderizarListaArchivo();
  }

  function renderizarListaArchivo() {
    const listaEl = $('#lista-carpetas-archivo');
    const resumenEl = $('#archivo-resumen');
    if (!listaEl) return;

    const carpetas = DB.Archivo.listarCarpetas(Estado.filtroArchivo);
    const totalActas = carpetas.reduce((acc, c) => acc + c.totalActas, 0);

    if (resumenEl) {
      resumenEl.textContent = `${carpetas.length} carpeta${carpetas.length !== 1 ? 's' : ''} de estudiante${carpetas.length !== 1 ? 's' : ''} Â· ${totalActas} acta${totalActas !== 1 ? 's' : ''} archivada${totalActas !== 1 ? 's' : ''}`;
    }

    if (carpetas.length === 0) {
      listaEl.innerHTML = Estado.filtroArchivo
        ? `<div class="estado-vacio" style="padding:28px 0;"><span class="vacio-icono">ðŸ”</span><div class="vacio-titulo">Sin coincidencias</div><div class="vacio-desc">No hay carpetas para "${escaparHTML(Estado.filtroArchivo)}".</div></div>`
        : `<div class="estado-vacio" style="padding:28px 0;"><span class="vacio-icono">ðŸ—‚ï¸</span><div class="vacio-titulo">Archivo vacÃ­o</div><div class="vacio-desc">Cada acta guardada o impresa se organizarÃ¡ automÃ¡ticamente en una carpeta por CÃ©dula del Estudiante.</div><button class="btn btn-primario" style="max-width:260px;margin:0 auto;" onclick="UI.navegarA('actas')">ðŸ“„ Generar Primera Acta</button></div>`;
      return;
    }

    const badgeClases = {
      'Abierto': 'badge-abierto',
      'En Seguimiento': 'badge-seguimiento',
      'Remitido': 'badge-remitido',
      'Cerrado': 'badge-cerrado',
    };

    listaEl.innerHTML = carpetas.map(c => {
      const cedSafe = escaparHTML(c.cedula);
      return `
<div class="carpeta-expediente" onclick="UI.abrirCarpetaEstudiante('${cedSafe}')">
  <div class="carpeta-icono">ðŸ“</div>
  <div class="expediente-info">
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <span class="carpeta-cedula-chip ${c.esCodigoTemporal ? 'temporal' : ''}">${cedSafe}</span>
      ${c.esCodigoTemporal ? '<span style="font-size:0.68rem;font-weight:700;color:#b45309;">CÃ³digo temporal</span>' : ''}
    </div>
    <div class="expediente-nombre">${escaparHTML(c.nombreEstudiante)}</div>
    <div class="expediente-detalle">${escaparHTML(c.gradoSeccion || 'Sin grado/secciÃ³n')}${c.edadEstudiante ? ' Â· ' + escaparHTML(c.edadEstudiante) + ' aÃ±os' : ''}</div>
  </div>
  <div class="expediente-meta">
    <span class="badge ${badgeClases[c.estado] || 'badge-abierto'}">${escaparHTML(c.estado)}</span>
    <span style="font-size:0.74rem;font-weight:700;color:var(--color-primario);">ðŸ“„ ${c.totalActas} acta${c.totalActas !== 1 ? 's' : ''}</span>
  </div>
</div>`;
    }).join('');
  }

  function abrirCarpetaEstudiante(cedula) {
    const carpeta = DB.Archivo.obtenerCarpeta(cedula);
    if (!carpeta) {
      mostrarSnackbar('No se encontrÃ³ la carpeta del estudiante.', 'error');
      return;
    }
    Estado.carpetaAbiertaCedula = carpeta.cedula;

    const modalId = 'modal-carpeta-estudiante';
    const existente = $(`#${modalId}`);
    if (existente) existente.remove();

    const badgeClases = {
      'Abierto': 'badge-abierto',
      'En Seguimiento': 'badge-seguimiento',
      'Remitido': 'badge-remitido',
      'Cerrado': 'badge-cerrado',
    };

    const actasHTML = carpeta.actas.length > 0
      ? carpeta.actas.map((acta, idx) => {
          const fechaTxt = DB.formatearFechaCorta(acta.fecha);
          const horaTxt = acta.fecha ? new Date(acta.fecha).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }) : '';
          const numTxt = acta.numeroActa ? `NÂ° ${escaparHTML(acta.numeroActa)}` : `#${idx + 1}`;
          return `
<div class="acta-archivo-item">
  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
    <div>
      <div style="font-size:0.72rem;font-weight:800;color:var(--color-secundario);">${numTxt} Â· ${fechaTxt}${horaTxt ? ' ' + horaTxt : ''}</div>
      <div style="font-size:0.9rem;font-weight:700;color:var(--color-primario);margin-top:2px;">${escaparHTML(acta.titulo || 'Acta')}</div>
      ${acta.motivo ? `<div style="font-size:0.78rem;color:var(--color-texto-claro);margin-top:2px;">${escaparHTML(acta.motivo)}</div>` : ''}
    </div>
  </div>
  <div class="acta-archivo-acciones">
    <button class="btn btn-outline btn-xs" onclick="UI.abrirActaGuardada('${acta.id}')">ðŸ‘ï¸ Ver / Editar</button>
    <button class="btn btn-acento btn-xs" onclick="UI.reimprimirActaGuardada('${acta.id}')">ðŸ–¨ï¸ Reimprimir PDF</button>
  </div>
</div>`;
        }).join('')
      : `<div class="estado-vacio" style="padding:20px 0;"><span class="vacio-icono">ðŸ“„</span><div class="vacio-titulo">Sin actas guardadas aÃºn</div><div class="vacio-desc">Agrega la primera acta de seguimiento para este estudiante.</div></div>`;

    const cedSafe = escaparHTML(carpeta.cedula);
    const html = `
<div id="${modalId}" class="modal-overlay" onclick="if(event.target===this)cerrarModal('${modalId}')">
  <div class="modal-contenido" style="max-height:95vh;">
    <div class="modal-handle"></div>
    <button class="modal-cerrar" onclick="cerrarModal('${modalId}')">âœ•</button>
    <div class="modal-titulo">ðŸ—‚ï¸ Carpeta de Expediente</div>

    <div class="tarjeta" style="margin-bottom:12px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <span class="carpeta-cedula-chip ${carpeta.esCodigoTemporal ? 'temporal' : ''}">${cedSafe}</span>
        <span id="carpeta-estado-badge" class="badge ${badgeClases[carpeta.estado] || 'badge-abierto'}">${escaparHTML(carpeta.estado)}</span>
      </div>
      <div style="font-size:1.05rem;font-weight:800;color:var(--color-primario);">${escaparHTML(carpeta.nombreEstudiante)}</div>
      <div style="font-size:0.83rem;color:var(--color-texto-claro);margin-top:3px;">
        ${escaparHTML(carpeta.gradoSeccion || 'Sin grado/secciÃ³n')}${carpeta.edadEstudiante ? ' Â· ' + escaparHTML(carpeta.edadEstudiante) + ' aÃ±os' : ''}
      </div>
      ${carpeta.nombreRepresentante ? `
      <div style="font-size:0.8rem;color:var(--color-texto);margin-top:8px;padding-top:8px;border-top:1px solid #f1f5f9;">
        <strong>Representante:</strong> ${escaparHTML(carpeta.nombreRepresentante)}
        ${carpeta.cedulaRepresentante ? ` Â· C.I.: ${escaparHTML(carpeta.cedulaRepresentante)}` : ''}
        ${carpeta.telefonoRepresentante ? ` Â· Tel: ${escaparHTML(carpeta.telefonoRepresentante)}` : ''}
      </div>` : ''}

      <div style="margin-top:12px;display:flex;align-items:center;gap:8px;">
        <label style="font-size:0.78rem;font-weight:700;color:var(--color-texto-claro);white-space:nowrap;">Estado del caso:</label>
        <select class="form-control" style="font-size:0.82rem;padding:6px 10px;" onchange="UI.cambiarEstadoCarpeta('${cedSafe}', this.value)">
          ${['Abierto','En Seguimiento','Remitido','Cerrado'].map(e =>
            `<option value="${e}" ${carpeta.estado === e ? 'selected' : ''}>${e}</option>`
          ).join('')}
        </select>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-bottom:14px;">
      <button class="btn btn-primario btn-sm" style="width:100%;" onclick="UI.nuevaActaDesdeCarpeta('${cedSafe}', 'entrevista')">
        âž• Nueva Acta de Seguimiento
      </button>
      <button class="btn btn-outline btn-sm" onclick="UI.mostrarSelectorTipoActaCarpeta('${cedSafe}')">
        ðŸ“„ Otra Acta
      </button>
    </div>

    <div class="tarjeta" style="margin-bottom:8px;">
      <div class="tarjeta-titulo"><span class="icono">ðŸ“‹</span> Actas en Orden CronolÃ³gico (${carpeta.totalActas})</div>
      ${actasHTML}
    </div>
  </div>
</div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => abrirModal(modalId), 50);
  }

  function cambiarEstadoCarpeta(cedula, nuevoEstado) {
    const carpeta = DB.Archivo.obtenerCarpeta(cedula);
    if (!carpeta) return;
    if (carpeta.expedientes && carpeta.expedientes.length > 0) {
      carpeta.expedientes.forEach(exp => DB.Expedientes.actualizar(exp.id, { estado: nuevoEstado }));
    } else {
      DB.Expedientes.asegurarPorCedula({
        cedulaEstudiante: carpeta.cedula,
        esCodigoTemporal: carpeta.esCodigoTemporal,
        nombreEstudiante: carpeta.nombreEstudiante,
        edadEstudiante: carpeta.edadEstudiante,
        gradoSeccion: carpeta.gradoSeccion,
        nombreRepresentante: carpeta.nombreRepresentante,
        cedulaRepresentante: carpeta.cedulaRepresentante,
        telefonoRepresentante: carpeta.telefonoRepresentante,
        estado: nuevoEstado,
      });
    }
    const badgeEl = $('#carpeta-estado-badge');
    if (badgeEl) {
      const badgeClases = {
        'Abierto': 'badge-abierto',
        'En Seguimiento': 'badge-seguimiento',
        'Remitido': 'badge-remitido',
        'Cerrado': 'badge-cerrado',
      };
      badgeEl.className = `badge ${badgeClases[nuevoEstado] || 'badge-abierto'}`;
      badgeEl.textContent = nuevoEstado;
    }
    renderizarListaArchivo();
    renderizarInicio();
    renderizarListaExpedientes();
    mostrarSnackbar(`Estado actualizado a: ${nuevoEstado}`, 'exito');
  }

  function nuevaActaDesdeCarpeta(cedula, tipoId = 'entrevista') {
    const carpeta = DB.Archivo.obtenerCarpeta(cedula);
    if (!carpeta) return;
    cerrarModal('modal-carpeta-estudiante');
    cerrarModal('modal-selector-acta-carpeta');
    const exp = carpeta.expedienteId ? DB.Expedientes.obtener(carpeta.expedienteId) : null;
    const datosHeredados = {
      expedienteId: carpeta.expedienteId || null,
      cedulaEstudiante: carpeta.cedula.startsWith('SIN-CEDULA') ? '' : carpeta.cedula,
      esCodigoTemporal: carpeta.esCodigoTemporal,
      nombreEstudiante: carpeta.nombreEstudiante === 'Estudiante sin nombre' ? '' : carpeta.nombreEstudiante,
      edadEstudiante: carpeta.edadEstudiante || '',
      gradoSeccion: carpeta.gradoSeccion === 'Sin grado/secciÃ³n' ? '' : carpeta.gradoSeccion,
      nombreRepresentante: carpeta.nombreRepresentante || '',
      cedulaRepresentante: carpeta.cedulaRepresentante || '',
      telefonoRepresentante: carpeta.telefonoRepresentante || '',
      motivo: exp?.motivo || '',
      descripcion: '',
    };
    setTimeout(() => iniciarGeneracionActa(tipoId, datosHeredados), 300);
  }

  function mostrarSelectorTipoActaCarpeta(cedula) {
    const modalId = 'modal-selector-acta-carpeta';
    const existente = $(`#${modalId}`);
    if (existente) existente.remove();
    const cedSafe = escaparHTML(cedula);

    const html = `
<div id="${modalId}" class="modal-overlay" onclick="if(event.target===this)cerrarModal('${modalId}')">
  <div class="modal-contenido">
    <div class="modal-handle"></div>
    <button class="modal-cerrar" onclick="cerrarModal('${modalId}')">âœ•</button>
    <div class="modal-titulo">ðŸ“„ Selecciona el Tipo de Acta</div>
    <p style="font-size:0.8rem;color:var(--color-texto-claro);margin-bottom:14px;">Se heredarÃ¡n automÃ¡ticamente los datos de la carpeta <strong>${cedSafe}</strong>.</p>
    <div class="tipo-acta-grid" style="margin-bottom:0;">
      ${GeneradorActas.TIPOS.map(tipo => `
      <div class="tipo-acta-btn" onclick="UI.nuevaActaDesdeCarpeta('${cedSafe}', '${tipo.id}')">
        <div class="acta-icono">${tipo.icono}</div>
        <div class="acta-info">
          <div class="acta-titulo">${tipo.titulo}</div>
          <div class="acta-desc">${tipo.descripcion}</div>
        </div>
        <div style="color:#94a3b8;font-size:1.1rem;">â€º</div>
      </div>`).join('')}
    </div>
  </div>
</div>`;
    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => abrirModal(modalId), 50);
  }

  function abrirActaGuardada(actaId, imprimirInmediato = false) {
    const acta = DB.Actas.obtener(actaId);
    if (!acta) {
      mostrarSnackbar('No se pudo cargar el acta solicitada.', 'error');
      return;
    }
    cerrarModal('modal-carpeta-estudiante');

    const exp = acta.expedienteId ? DB.Expedientes.obtener(acta.expedienteId) : null;
    const cedula = DB.normalizarCedula(acta.cedulaEstudiante || exp?.cedulaEstudiante || '', acta.esCodigoTemporal || exp?.esCodigoTemporal);

    Estado.actaActual = {
      guardadaId: acta.id,
      numeroActa: acta.numeroActa || '',
      tipoId: acta.tipo || 'entrevista',
      titulo: acta.titulo || 'Acta',
      expId: acta.expedienteId || exp?.id || null,
      datos: {
        nombreEstudiante: acta.nombreEstudiante || exp?.nombreEstudiante || '',
        edad: acta.edadEstudiante || exp?.edadEstudiante || '',
        cedulaEstudiante: cedula,
        esCodigoTemporal: !!acta.esCodigoTemporal || cedula.startsWith('TEMP-'),
        gradoSeccion: acta.gradoSeccion || exp?.gradoSeccion || '',
        nombreRepresentante: acta.nombreRepresentante || exp?.nombreRepresentante || '',
        cedulaRepresentante: acta.cedulaRepresentante || exp?.cedulaRepresentante || '',
        telefonoRepresentante: acta.telefonoRepresentante || exp?.telefonoRepresentante || '',
        motivo: acta.motivo || exp?.motivo || '',
        descripcion: acta.descripcion || '',
      },
    };

    const panelVP = $('#panel-vista-previa');
    const docEditable = $('#documento-editable');
    if (panelVP && docEditable) {
      docEditable.innerHTML = acta.contenido || '';
      panelVP.classList.add('visible');
      panelVP.querySelector('.vista-previa-titulo').textContent = acta.titulo || 'Acta';
      const subEl = $('#vista-previa-subtitulo');
      if (subEl) {
        subEl.textContent = [cedula || 'Sin cÃ©dula', Estado.actaActual.datos.nombreEstudiante, acta.numeroActa ? `NÂ° ${acta.numeroActa}` : ''].filter(Boolean).join(' Â· ');
      }
      if (imprimirInmediato) {
        setTimeout(() => imprimirActa(), 200);
      }
    }
  }

  function reimprimirActaGuardada(actaId) {
    abrirActaGuardada(actaId, true);
  }

  /* =========================================================
     PANTALLA: ACTAS
     ========================================================= */
  function desvincularExpedienteActa() {
    Estado.expedienteActual = null;
    renderizarMenuActas();
  }

  function renderizarMenuActas() {
    const container = $('#pantalla-actas');
    if (!container) return;

    const expVinculado = Estado.expedienteActual ? DB.Expedientes.obtener(Estado.expedienteActual) : null;

    container.innerHTML = `
<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:16px;">
  <h2 style="font-size:1.1rem;font-weight:800;color:var(--color-primario);">Generador de Actas</h2>
  <button class="btn btn-outline btn-xs" onclick="UI.navegarA('archivo')">ðŸ—‚ï¸ Ver Archivo</button>
</div>

${expVinculado ? `
<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:#ecfdf5;border:1px solid #86efac;border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:0.82rem;color:#166534;">
  <div>ðŸ“‚ Vinculado al expediente de <strong>${escaparHTML(expVinculado.nombreEstudiante)}</strong>${expVinculado.cedulaEstudiante ? ` (${escaparHTML(expVinculado.cedulaEstudiante)})` : ''}</div>
  <button class="btn btn-xs" style="background:#fff;border:1px solid #86efac;color:#166534;" onclick="UI.desvincularExpedienteActa()">âœ• Desvincular</button>
</div>` : ''}

<div style="background:linear-gradient(135deg,#eff6ff,#dbeafe);border-radius:14px;padding:14px 16px;margin-bottom:20px;border:1px solid #bfdbfe;">
  <div style="font-size:0.82rem;font-weight:700;color:#1d4ed8;margin-bottom:4px;">âš–ï¸ DistinciÃ³n Legal LOPNNA</div>
  <div style="font-size:0.8rem;color:#1e40af;line-height:1.5;">
    <strong>Menos de 14 aÃ±os:</strong> CPNNA Ãºnicamente (Art. 532 LOPNNA)<br>
    <strong>14 a 17 aÃ±os:</strong> CPNNA + FiscalÃ­a del Ministerio PÃºblico (Arts. 531-533 LOPNNA)
  </div>
</div>

<div class="tipo-acta-grid">
${GeneradorActas.TIPOS.map(tipo => `
  <div class="tipo-acta-btn" onclick="UI.iniciarGeneracionActa('${tipo.id}')">
    <div class="acta-icono">${tipo.icono}</div>
    <div class="acta-info">
      <div class="acta-titulo">${tipo.titulo}</div>
      <div class="acta-desc">${tipo.descripcion}</div>
    </div>
    <div style="color:#94a3b8;font-size:1.1rem;">â€º</div>
  </div>
`).join('')}
</div>`;
  }

  function actualizarPreviewCodigoTemporal(prefix = 'acta') {
    const chk = $(`#${prefix}-sin-cedula`);
    const cedInput = $(`#${prefix}-cedula`);
    const repCedInput = $(`#${prefix}-rep-cedula`);
    const hintEl = $(`#${prefix}-codigo-temp-hint`);
    if (!chk || !cedInput) return;

    if (chk.checked) {
      const repNorm = DB.normalizarCedula(repCedInput?.value || '');
      const tempCode = repNorm ? DB.normalizarCedula(repNorm, true) : '';
      cedInput.value = tempCode;
      cedInput.readOnly = true;
      cedInput.placeholder = 'Se genera con la C.I. del representante';
      if (hintEl) {
        hintEl.style.display = 'block';
        hintEl.textContent = tempCode
          ? `CÃ³digo temporal asignado: ${tempCode}`
          : 'Ingresa la C.I. del Representante para generar el cÃ³digo temporal.';
      }
    } else {
      cedInput.readOnly = false;
      cedInput.placeholder = 'V-00000000';
      if (cedInput.value.startsWith('TEMP-')) cedInput.value = '';
      if (hintEl) hintEl.style.display = 'none';
    }
  }

  function iniciarGeneracionActa(tipoId, datosHeredados = null) {
    const modalId = 'modal-datos-acta';
    const existente = $(`#${modalId}`);
    if (existente) existente.remove();

    const tipoInfo = GeneradorActas.TIPOS.find(t => t.id === tipoId);

    // Detectar si venimos de una carpeta o de un expediente
    const expId = datosHeredados?.expedienteId || Estado.expedienteActual || null;
    const exp = datosHeredados || (expId ? DB.Expedientes.obtener(expId) : null);
    const esTempInicial = !!exp?.esCodigoTemporal || String(exp?.cedulaEstudiante || '').startsWith('TEMP-');

    const html = `
<div id="${modalId}" class="modal-overlay" onclick="if(event.target===this)cerrarModal('${modalId}')">
  <div class="modal-contenido">
    <div class="modal-handle"></div>
    <button class="modal-cerrar" onclick="cerrarModal('${modalId}')">âœ•</button>
    <div class="modal-titulo">${tipoInfo?.icono || 'ðŸ“„'} ${tipoInfo?.titulo || 'Acta'}</div>

    <div class="form-grupo">
      <label class="form-label">Nombre del Estudiante <span class="requerido">*</span></label>
      <input class="form-control" id="acta-nombre" placeholder="Nombre completo" value="${escaparHTML(exp?.nombreEstudiante || '')}">
    </div>
    <div class="form-fila">
      <div class="form-grupo">
        <label class="form-label">Edad (aÃ±os)</label>
        <input class="form-control" id="acta-edad" type="number" min="3" max="20" placeholder="Ej: 13" value="${escaparHTML(exp?.edadEstudiante || '')}">
      </div>
      <div class="form-grupo">
        <label class="form-label">CÃ©dula del Estudiante <span class="requerido">*</span></label>
        <input class="form-control" id="acta-cedula" placeholder="V-00000000" value="${escaparHTML(exp?.cedulaEstudiante || '')}">
      </div>
    </div>

    <div style="margin:-6px 0 14px;padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
      <label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;font-weight:600;color:var(--color-texto);cursor:pointer;">
        <input type="checkbox" id="acta-sin-cedula" ${esTempInicial ? 'checked' : ''} onchange="UI.actualizarPreviewCodigoTemporal('acta')">
        El estudiante aÃºn no tiene cÃ©dula propia (usar cÃ³digo temporal con C.I. del representante)
      </label>
      <div id="acta-codigo-temp-hint" style="display:none;margin-top:6px;font-size:0.75rem;font-weight:700;color:#b45309;"></div>
    </div>

    <div class="form-grupo">
      <label class="form-label">Grado y SecciÃ³n</label>
      <input class="form-control" id="acta-grado" placeholder="Ej: 3er AÃ±o, SecciÃ³n A" value="${escaparHTML(exp?.gradoSeccion || '')}">
    </div>
    <div class="form-grupo">
      <label class="form-label">Nombre del Representante</label>
      <input class="form-control" id="acta-rep-nombre" placeholder="Nombre y apellidos" value="${escaparHTML(exp?.nombreRepresentante || '')}">
    </div>
    <div class="form-fila">
      <div class="form-grupo">
        <label class="form-label">C.I. Representante</label>
        <input class="form-control" id="acta-rep-cedula" placeholder="V-00000000" value="${escaparHTML(exp?.cedulaRepresentante || '')}" oninput="UI.actualizarPreviewCodigoTemporal('acta')">
      </div>
      <div class="form-grupo">
        <label class="form-label">TelÃ©fono Rep.</label>
        <input class="form-control" id="acta-rep-tel" type="tel" placeholder="04xx-0000000" value="${escaparHTML(exp?.telefonoRepresentante || '')}">
      </div>
    </div>
    <div class="form-grupo">
      <label class="form-label">Motivo <span class="requerido">*</span></label>
      <input class="form-control" id="acta-motivo" placeholder="Motivo del acta..." value="${escaparHTML(exp?.motivo || '')}">
    </div>
    <div class="form-grupo">
      <label class="form-label">DescripciÃ³n / Hechos</label>
      <textarea class="form-control" id="acta-descripcion" rows="4" placeholder="Describe los hechos de forma objetiva y cronolÃ³gica...">${escaparHTML(exp?.descripcion || '')}</textarea>
    </div>

    <div id="alerta-edad-acta" style="display:none;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:0.82rem;"></div>

    <button class="btn btn-acento mt-8" onclick="UI.previsualizarActa('${tipoId}', ${expId ? `'${expId}'` : 'null'})">
      ðŸ‘ï¸ Vista Previa y EdiciÃ³n
    </button>
  </div>
</div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => abrirModal(modalId), 50);
    actualizarPreviewCodigoTemporal('acta');

    // Listener para alerta de edad
    const edadInput = $('#acta-edad');
    if (edadInput) {
      const actualizarAlertaEdad = () => {
        const edad = parseInt(edadInput.value, 10);
        const alertaEl = $('#alerta-edad-acta');
        if (!alertaEl) return;
        if (isNaN(edad) || edad <= 0) { alertaEl.style.display = 'none'; return; }
        alertaEl.style.display = 'block';
        if (edad < 14) {
          alertaEl.style.background = '#fef3c7';
          alertaEl.style.border = '1px solid #f59e0b';
          alertaEl.style.color = '#92400e';
          alertaEl.innerHTML = `âš–ï¸ <strong>Menor de 14 aÃ±os:</strong> RemisiÃ³n exclusiva al CPNNA (Art. 532 LOPNNA). No aplica responsabilidad penal adolescente.`;
        } else {
          alertaEl.style.background = '#fee2e2';
          alertaEl.style.border = '1px solid #fca5a5';
          alertaEl.style.color = '#7f1d1d';
          alertaEl.innerHTML = `âš–ï¸ <strong>14 aÃ±os o mÃ¡s:</strong> Aplica el Sistema Penal de Responsabilidad del Adolescente (Arts. 531-533 LOPNNA). Puede remitirse a CPNNA + FiscalÃ­a.`;
        }
      };
      edadInput.addEventListener('input', actualizarAlertaEdad);
      if (edadInput.value) actualizarAlertaEdad();
    }
  }

  function previsualizarActa(tipoId, expId) {
    const sinCedula = $('#acta-sin-cedula')?.checked || false;
    const cedulaRepNorm = DB.normalizarCedula($('#acta-rep-cedula')?.value.trim() || '');
    const cedulaEstRaw = $('#acta-cedula')?.value.trim() || '';
    const cedulaEstNorm = sinCedula
      ? (cedulaRepNorm ? DB.normalizarCedula(cedulaRepNorm, true) : '')
      : DB.normalizarCedula(cedulaEstRaw);

    const datos = {
      nombreEstudiante:      $('#acta-nombre')?.value.trim() || '',
      edad:                  $('#acta-edad')?.value.trim() || '',
      cedulaEstudiante:      cedulaEstNorm,
      esCodigoTemporal:      sinCedula || cedulaEstNorm.startsWith('TEMP-'),
      gradoSeccion:          $('#acta-grado')?.value.trim() || '',
      nombreRepresentante:   $('#acta-rep-nombre')?.value.trim() || '',
      cedulaRepresentante:   cedulaRepNorm,
      telefonoRepresentante: $('#acta-rep-tel')?.value.trim() || '',
      motivo:                $('#acta-motivo')?.value.trim() || '',
      descripcion:           $('#acta-descripcion')?.value.trim() || '',
    };

    if (!datos.nombreEstudiante || !datos.motivo) {
      mostrarSnackbar('Completa al menos el nombre del estudiante y el motivo.', 'error');
      return;
    }

    if (!datos.cedulaEstudiante) {
      mostrarSnackbar(
        sinCedula
          ? 'Ingresa la C.I. del Representante para generar el cÃ³digo temporal del estudiante.'
          : 'La CÃ©dula del Estudiante es obligatoria (o marca la opciÃ³n de cÃ³digo temporal).',
        'error'
      );
      return;
    }

    cerrarModal('modal-datos-acta');

    const resultadoGen = GeneradorActas.generarConMeta(tipoId, datos);
    const tipoInfo = GeneradorActas.TIPOS.find(t => t.id === tipoId);

    // Guardar referencia
    Estado.actaActual = {
      tipoId,
      numeroActa: resultadoGen.numero,
      titulo: tipoInfo?.titulo || 'Acta',
      datos,
      expId,
    };

    // Mostrar panel de vista previa
    const panelVP = $('#panel-vista-previa');
    const docEditable = $('#documento-editable');

    if (panelVP && docEditable) {
      docEditable.innerHTML = resultadoGen.html;
      panelVP.classList.add('visible');
      panelVP.querySelector('.vista-previa-titulo').textContent = tipoInfo?.titulo || 'Acta';
      const subEl = $('#vista-previa-subtitulo');
      if (subEl) {
        subEl.textContent = `${datos.cedulaEstudiante} Â· ${datos.nombreEstudiante} Â· NÂ° ${resultadoGen.numero}`;
      }
    }
  }

  function cerrarVistaPrevia() {
    const panelVP = $('#panel-vista-previa');
    if (panelVP) panelVP.classList.remove('visible');
    Estado.actaActual = null;
    document.title = 'DefensorÃ­a Escolar Pro';
  }

  function abrirModalVincularCedula(accionPendiente) {
    const modalId = 'modal-vincular-cedula';
    const existente = $(`#${modalId}`);
    if (existente) existente.remove();

    const datos = Estado.actaActual?.datos || {};
    const html = `
<div id="${modalId}" class="modal-overlay" onclick="if(event.target===this)cerrarModal('${modalId}')">
  <div class="modal-contenido">
    <div class="modal-handle"></div>
    <button class="modal-cerrar" onclick="cerrarModal('${modalId}')">âœ•</button>
    <div class="modal-titulo">ðŸªª Vincular CÃ©dula del Estudiante</div>
    <p style="font-size:0.84rem;color:var(--color-texto-claro);margin-bottom:14px;line-height:1.5;">
      Para guardar, imprimir o exportar el acta en PDF es obligatorio vincular la <strong>CÃ©dula del Estudiante</strong> (o generar un cÃ³digo temporal con la C.I. del representante).
    </p>

    <div class="form-grupo">
      <label class="form-label">CÃ©dula del Estudiante <span class="requerido">*</span></label>
      <input class="form-control" id="vincular-cedula" placeholder="V-00000000" value="${escaparHTML(datos.cedulaEstudiante || '')}">
    </div>

    <div style="margin-bottom:14px;padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
      <label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;font-weight:600;color:var(--color-texto);cursor:pointer;">
        <input type="checkbox" id="vincular-sin-cedula" onchange="UI.actualizarPreviewCodigoTemporal('vincular')">
        AÃºn no tiene cÃ©dula propia (cÃ³digo temporal con C.I. del representante)
      </label>
      <div id="vincular-codigo-temp-hint" style="display:none;margin-top:6px;font-size:0.75rem;font-weight:700;color:#b45309;"></div>
    </div>

    <div class="form-grupo">
      <label class="form-label">C.I. del Representante</label>
      <input class="form-control" id="vincular-rep-cedula" placeholder="V-00000000" value="${escaparHTML(datos.cedulaRepresentante || '')}" oninput="UI.actualizarPreviewCodigoTemporal('vincular')">
    </div>

    <button class="btn btn-primario mt-8" onclick="UI.confirmarVincularCedula('${accionPendiente}')">
      âœ… Vincular y Continuar
    </button>
  </div>
</div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => abrirModal(modalId), 50);
  }

  function confirmarVincularCedula(accionPendiente) {
    if (!Estado.actaActual) return;
    const sinCedula = $('#vincular-sin-cedula')?.checked || false;
    const repCedNorm = DB.normalizarCedula($('#vincular-rep-cedula')?.value.trim() || '');
    const estRaw = $('#vincular-cedula')?.value.trim() || '';
    const cedulaFinal = sinCedula
      ? (repCedNorm ? DB.normalizarCedula(repCedNorm, true) : '')
      : DB.normalizarCedula(estRaw);

    if (!cedulaFinal) {
      mostrarSnackbar(
        sinCedula
          ? 'Ingresa la C.I. del Representante para generar el cÃ³digo temporal.'
          : 'Ingresa una CÃ©dula del Estudiante vÃ¡lida.',
        'error'
      );
      return;
    }

    Estado.actaActual.datos = Estado.actaActual.datos || {};
    Estado.actaActual.datos.cedulaEstudiante = cedulaFinal;
    Estado.actaActual.datos.esCodigoTemporal = sinCedula || cedulaFinal.startsWith('TEMP-');
    if (repCedNorm) Estado.actaActual.datos.cedulaRepresentante = repCedNorm;

    const subEl = $('#vista-previa-subtitulo');
    if (subEl) {
      subEl.textContent = [cedulaFinal, Estado.actaActual.datos.nombreEstudiante, Estado.actaActual.numeroActa ? `NÂ° ${Estado.actaActual.numeroActa}` : ''].filter(Boolean).join(' Â· ');
    }

    cerrarModal('modal-vincular-cedula');
    if (accionPendiente === 'imprimir') {
      imprimirActa();
    } else {
      guardarActa();
    }
  }

  function guardarActa(opciones = {}) {
    const docEditable = $('#documento-editable');
    if (!docEditable || !Estado.actaActual) return false;

    const datos = Estado.actaActual.datos || {};
    const cedulaNorm = DB.normalizarCedula(datos.cedulaEstudiante || '', !!datos.esCodigoTemporal);
    if (!cedulaNorm) {
      abrirModalVincularCedula(opciones.accionPendiente || 'guardar');
      return false;
    }
    datos.cedulaEstudiante = cedulaNorm;
    datos.esCodigoTemporal = !!datos.esCodigoTemporal || cedulaNorm.startsWith('TEMP-');

    // Asegurar carpeta/expediente del estudiante por cÃ©dula
    let expId = Estado.actaActual.expId;
    const expAsegurado = DB.Expedientes.asegurarPorCedula({
      nombreEstudiante: datos.nombreEstudiante,
      edadEstudiante: datos.edad,
      cedulaEstudiante: cedulaNorm,
      esCodigoTemporal: datos.esCodigoTemporal,
      gradoSeccion: datos.gradoSeccion,
      nombreRepresentante: datos.nombreRepresentante,
      cedulaRepresentante: datos.cedulaRepresentante,
      telefonoRepresentante: datos.telefonoRepresentante,
      motivo: datos.motivo,
      descripcion: datos.descripcion,
    });
    if (!expId && expAsegurado) {
      expId = expAsegurado.id;
      Estado.actaActual.expId = expId;
    }

    if (Estado.actaActual.guardadaId) {
      DB.Actas.actualizar(Estado.actaActual.guardadaId, {
        contenido: docEditable.innerHTML,
        cedulaEstudiante: cedulaNorm,
        esCodigoTemporal: datos.esCodigoTemporal,
        cedulaRepresentante: datos.cedulaRepresentante || '',
        expedienteId: expId || null,
      });
    } else {
      const numeroActa = Estado.actaActual.numeroActa || GeneradorActas.siguienteNumero();
      Estado.actaActual.numeroActa = numeroActa;
      const actaGuardada = DB.Actas.guardar({
        numeroActa,
        tipo:                  Estado.actaActual.tipoId,
        titulo:                Estado.actaActual.titulo,
        contenido:             docEditable.innerHTML,
        expedienteId:          expId || null,
        cedulaEstudiante:      cedulaNorm,
        esCodigoTemporal:      datos.esCodigoTemporal,
        nombreEstudiante:      datos.nombreEstudiante || '',
        edadEstudiante:        datos.edad || '',
        gradoSeccion:          datos.gradoSeccion || '',
        nombreRepresentante:   datos.nombreRepresentante || '',
        cedulaRepresentante:   datos.cedulaRepresentante || '',
        telefonoRepresentante: datos.telefonoRepresentante || '',
        motivo:                datos.motivo || '',
        descripcion:           datos.descripcion || '',
      });
      Estado.actaActual.guardadaId = actaGuardada.id;

      // Vincular al expediente si corresponde
      if (expId) {
        DB.Expedientes.vincularActa(expId, actaGuardada.id);
        DB.Expedientes.agregarBitacora(expId, {
          tipo: 'remision',
          texto: `Acta archivada (${cedulaNorm}): "${Estado.actaActual.titulo}" NÂ° ${numeroActa}`,
        });
      }
    }

    renderizarInicio();
    renderizarListaExpedientes();
    if (Estado.pantallaActual === 'archivo') renderizarListaArchivo();
    if (!opciones.silencioso) {
      mostrarSnackbar(`Acta guardada en carpeta ${cedulaNorm}.`, 'exito');
    }
    return true;
  }

  function slugNombreArchivo(texto) {
    return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function generarNombreArchivoPDF(actaActual) {
    const datos = actaActual?.datos || {};
    const cedula = DB.normalizarCedula(datos.cedulaEstudiante || 'SIN_CEDULA', !!datos.esCodigoTemporal);
    const nombre = slugNombreArchivo(datos.nombreEstudiante || 'Estudiante') || 'Estudiante';
    const tiposSlug = {
      'compromiso':     'Acta_Compromiso',
      'remision-cpnna': 'Acta_Remision_CPNNA',
      'remision-penal': 'Acta_Remision_SPRA',
      'apertura':       'Acta_Apertura',
      'entrevista':     'Acta_Seguimiento',
      'cierre':         'Acta_Cierre',
    };
    const tipoSlug = tiposSlug[actaActual?.tipoId] || slugNombreArchivo(actaActual?.titulo || 'Acta');
    const numero = String(actaActual?.numeroActa || GeneradorActas.siguienteNumero()).replace(/^NÂ°\s*/i, '').replace(/[^\w-]+/g, '');
    return `${cedula}_${nombre}_${tipoSlug}_${numero}`;
  }

  function imprimirActa() {
    // Guardar automÃ¡ticamente y exigir cÃ©dula antes de imprimir/exportar PDF
    const ok = guardarActa({ accionPendiente: 'imprimir', silencioso: true });
    if (!ok) return;

    const nombrePDF = generarNombreArchivoPDF(Estado.actaActual);
    const tituloOriginal = 'DefensorÃ­a Escolar Pro';
    document.title = nombrePDF;

    mostrarSnackbar(`Archivo PDF sugerido: ${nombrePDF}.pdf`, 'info', 5000);

    const restaurarTitulo = () => {
      document.title = tituloOriginal;
      window.removeEventListener('afterprint', restaurarTitulo);
    };
    window.addEventListener('afterprint', restaurarTitulo);
    setTimeout(restaurarTitulo, 15000);

    window.print();
  }

  function generarActaDesdeExpediente(expId) {
    Estado.expedienteActual = expId;
    cerrarModal('modal-expediente-detalle');
    setTimeout(() => {
      navegarA('actas', { mantenerExpediente: true });
    }, 300);
  }

  /* =========================================================
     RESPALDO: EXPORTAR E IMPORTAR EXPEDIENTES (JSON)
     ========================================================= */
  function exportarRespaldoExpedientes() {
    const respaldo = DB.Respaldo.exportar();
    const json = JSON.stringify(respaldo, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const fecha = new Date().toISOString().slice(0, 10);
    const nombreArchivo = `Respaldo_Expedientes_Defensoria_${fecha}.json`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    mostrarSnackbar(`Respaldo exportado (${respaldo.expedientes.length} expedientes, ${respaldo.actas.length} actas).`, 'exito', 4000);
  }

  function abrirImportarRespaldo() {
    const input = $('#input-importar-respaldo');
    if (input) {
      input.value = '';
      input.click();
    }
  }

  function procesarArchivoRespaldo(input) {
    const file = input?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const datos = JSON.parse(e.target.result);
        if (!datos || typeof datos !== 'object' || (!Array.isArray(datos.expedientes) && !Array.isArray(datos.actas))) {
          throw new Error('Formato de respaldo invÃ¡lido.');
        }
        Estado.respaldoPendiente = datos;
        mostrarModalImportarRespaldo(datos, file.name);
      } catch (err) {
        mostrarSnackbar(err.message || 'No se pudo leer el archivo de respaldo.', 'error', 4000);
      }
    };
    reader.readAsText(file, 'UTF-8');
  }

  function mostrarModalImportarRespaldo(datos, nombreArchivo) {
    const modalId = 'modal-importar-respaldo';
    const existente = $(`#${modalId}`);
    if (existente) existente.remove();

    const cantExp = Array.isArray(datos.expedientes) ? datos.expedientes.length : 0;
    const cantActas = Array.isArray(datos.actas) ? datos.actas.length : 0;
    const fechaTxt = datos.fechaExportacion ? new Date(datos.fechaExportacion).toLocaleString('es-VE') : 'Desconocida';

    const html = `
<div id="${modalId}" class="modal-overlay" onclick="if(event.target===this)cerrarModal('${modalId}')">
  <div class="modal-contenido">
    <div class="modal-handle"></div>
    <button class="modal-cerrar" onclick="cerrarModal('${modalId}')">âœ•</button>
    <div class="modal-titulo">ðŸ“¥ Importar Respaldo</div>
    <div class="tarjeta" style="margin-bottom:14px;">
      <div style="font-size:0.84rem;line-height:1.7;">
        <strong>Archivo:</strong> ${escaparHTML(nombreArchivo)}<br>
        <strong>Fecha del respaldo:</strong> ${escaparHTML(fechaTxt)}<br>
        <strong>Contenido:</strong> ${cantExp} expediente(s) Â· ${cantActas} acta(s)
      </div>
    </div>
    <p style="font-size:0.82rem;color:var(--color-texto-claro);margin-bottom:14px;">
      Elige cÃ³mo deseas restaurar la informaciÃ³n en este dispositivo:
    </p>
    <button class="btn btn-primario mb-12" onclick="UI.confirmarImportarRespaldo('combinar')">
      âž• Combinar con expedientes actuales (Recomendado)
    </button>
    <button class="btn btn-outline" style="color:var(--color-peligro);border-color:var(--color-peligro);" onclick="UI.confirmarImportarRespaldo('reemplazar')">
      â™»ï¸ Reemplazar todo con este respaldo
    </button>
  </div>
</div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => abrirModal(modalId), 50);
  }

  function confirmarImportarRespaldo(modo) {
    if (!Estado.respaldoPendiente) return;
    if (modo === 'reemplazar' && !confirm('Â¿Reemplazar TODOS los expedientes y actas actuales por los del respaldo?')) {
      return;
    }
    try {
      const res = DB.Respaldo.importar(Estado.respaldoPendiente, modo);
      Estado.respaldoPendiente = null;
      cerrarModal('modal-importar-respaldo');
      actualizarHeader();
      renderizarInicio();
      renderizarExpedientes();
      renderizarArchivoExpedientes();
      if (Estado.pantallaActual === 'perfil') renderizarPerfil();
      mostrarSnackbar(`Respaldo importado: ${res.expedientesTotal} expedientes y ${res.actasTotal} actas disponibles.`, 'exito', 4500);
    } catch (err) {
      mostrarSnackbar(err.message || 'Error al importar el respaldo.', 'error');
    }
  }

  /* =========================================================
     TOOLBAR DEL EDITOR
     ========================================================= */
  function formatearTextoEditor(comando, valor = null) {
    $('#documento-editable')?.focus();
    document.execCommand(comando, false, valor);
  }

  /* =========================================================
     PANTALLA: CHATBOT HÃBRIDO (ONLINE GEMINI + OFFLINE DOCUMENTAL)
     ========================================================= */
  let chatPensando = false;

  function actualizarEstadoChatBadge() {
    const badge = $('#chat-modo-badge');
    if (!badge || typeof Chatbot === 'undefined') return;
    const m = Chatbot.obtenerModoActual();
    if (m.online && m.apiKeyConfigurada) {
      badge.className = 'chat-modo-sub online';
      badge.textContent = 'ðŸŸ¢ Modo Online IA Â· Gemini 2.5 Flash activo';
    } else if (m.online && !m.apiKeyConfigurada) {
      badge.className = 'chat-modo-sub offline';
      badge.textContent = 'ðŸ“š Motor Local Documental Â· Configura API Key en âš™ï¸ para IA';
    } else {
      badge.className = 'chat-modo-sub offline';
      badge.textContent = 'ðŸŸ  Sin Internet Â· Motor Local Documental activo';
    }
  }

  function renderizarSugerenciasChat() {
    const box = $('#sugerencias-chat');
    if (!box || typeof Chatbot === 'undefined') return;
    box.innerHTML = (Chatbot.SUGERENCIAS_INICIALES || []).map((txt, idx) => `
      <button type="button" class="sugerencia-chip" onclick="UI.seleccionarSugerenciaChat(${idx})">
        ${escaparHTML(txt)}
      </button>
    `).join('');
  }

  function renderizarChatbot() {
    const container = $('#pantalla-chatbot');
    if (!container) return;

    // Solo inicializar si estÃ¡ vacÃ­o
    if (Estado.chatHistorial.length === 0) {
      Estado.chatHistorial = [];
      agregarMensajeChat(Chatbot.MENSAJE_BIENVENIDA, 'bot');
    }

    actualizarEstadoChatBadge();
    renderizarSugerenciasChat();
    renderizarMensajesChat();
  }

  function agregarMensajeChat(respuesta, origen) {
    Estado.chatHistorial.push({ respuesta, origen });
  }

  function renderizarMensajesChat() {
    const container = $('#chat-mensajes');
    if (!container) return;

    const htmlMensajes = Estado.chatHistorial.map((item, idx) => {
      if (item.origen === 'usuario') {
        return `<div class="chat-burbuja usuario">${escaparHTML(item.respuesta.texto).replace(/\n/g, '<br>')}</div>`;
      }

      const articulosHTML = (item.respuesta.articulos || [])
        .filter(a => a)
        .map(a => `<span class="articulo-ref">${escaparHTML(a)}</span>`).join(' ');

      const botonActa = item.respuesta.tipoActa
        ? `<button class="btn-acta-chatbot" onclick="UI.iniciarDesdeChat('${escaparHTML(item.respuesta.tipoActa)}')">ðŸ“„ Redactar ${escaparHTML(item.respuesta.sugerenciaActa || 'acta correspondiente')}</button>`
        : '';

      const botonCopiar = idx > 0
        ? `<button type="button" class="btn-copiar-chat" onclick="UI.copiarMensajeChat(${idx})" title="Copiar orientaciÃ³n para usar en acta o nota">ðŸ“‹ Copiar</button>`
        : '';

      const urgente = item.respuesta.urgente
        ? `<div style="background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:6px 10px;margin-bottom:8px;font-size:0.78rem;font-weight:700;color:#b91c1c;">ðŸš¨ CASO URGENTE - Prohibido conciliar / ActÃºa de inmediato</div>`
        : '';

      const modoEtiqueta = item.respuesta.modo === 'online'
        ? '<span class="chat-engine-tag online">âœ¨ Gemini 2.5 Flash</span>'
        : '<span class="chat-engine-tag offline">ðŸ“š Documental Offline</span>';

      const aviso = item.respuesta.avisoFallback
        ? `<div class="chat-aviso-fallback">â„¹ï¸ ${escaparHTML(item.respuesta.avisoFallback)}</div>`
        : '';

      return `
<div class="chat-burbuja bot">
  <div class="bot-avatar-fila">
    <span class="bot-avatar" style="margin-bottom:0;">ðŸ›¡ï¸ AcompaÃ±ante Escolar</span>
    ${modoEtiqueta}
  </div>
  ${urgente}
  ${aviso}
  <div class="chat-md-cuerpo">${formatearMarkdown(item.respuesta.texto)}</div>
  ${articulosHTML ? `<div style="margin-top:8px;">${articulosHTML}</div>` : ''}
  ${(botonActa || botonCopiar) ? `<div class="chat-acciones-burbuja">${botonActa}${botonCopiar}</div>` : ''}
</div>`;
    }).join('');

    const htmlPensando = chatPensando
      ? `<div class="chat-burbuja bot"><div class="bot-avatar-fila"><span class="bot-avatar" style="margin-bottom:0;">ðŸ›¡ï¸ AcompaÃ±ante Escolar</span></div><div class="chat-escribiendo"><span class="typing-dots"><span></span><span></span><span></span></span> Analizando tu consulta...</div></div>`
      : '';

    container.innerHTML = htmlMensajes + htmlPensando;

    setTimeout(() => {
      if (typeof container.scrollTo === 'function') {
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
      } else {
        container.scrollTop = container.scrollHeight;
      }
    }, 60);
  }

  function autoAjustarChatInput(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }

  async function enviarMensajeChat() {
    if (chatPensando) return;
    const input = $('#chat-input');
    const btnEnviar = $('#btn-enviar-chat');
    if (!input) return;
    const texto = input.value.trim();
    if (!texto) return;

    agregarMensajeChat({ texto }, 'usuario');
    input.value = '';
    input.style.height = 'auto';
    chatPensando = true;
    if (btnEnviar) btnEnviar.disabled = true;
    renderizarMensajesChat();
    actualizarEstadoChatBadge();

    try {
      const modo = Chatbot.obtenerModoActual();
      const respuestaPromise = Chatbot.generarRespuestaHibrida(texto, Estado.chatHistorial);
      // Breve cadencia natural en modo offline para una transiciÃ³n conversacional agradable
      if (!(modo.online && modo.apiKeyConfigurada)) {
        await new Promise(r => setTimeout(r, 260));
      }
      const respuesta = await respuestaPromise;
      chatPensando = false;
      if (btnEnviar) btnEnviar.disabled = false;
      agregarMensajeChat(respuesta, 'bot');
      renderizarMensajesChat();
    } catch (_) {
      chatPensando = false;
      if (btnEnviar) btnEnviar.disabled = false;
      const respaldo = Chatbot.generarRespuesta(texto, Estado.chatHistorial);
      agregarMensajeChat(respaldo, 'bot');
      renderizarMensajesChat();
    }
    if (input) input.focus();
  }

  function reiniciarChat() {
    if (chatPensando) return;
    Estado.chatHistorial = [];
    renderizarChatbot();
    mostrarSnackbar('Nueva conversaciÃ³n iniciada.', 'info', 2000);
  }

  function copiarMensajeChat(idx) {
    const item = Estado.chatHistorial[idx];
    if (!item || !item.respuesta || !item.respuesta.texto) return;
    const limpio = String(item.respuesta.texto).replace(/\*\*/g, '');
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(limpio)
        .then(() => mostrarSnackbar('Respuesta copiada al portapapeles.', 'exito', 2200))
        .catch(() => mostrarSnackbar('No se pudo copiar automÃ¡ticamente.', 'error'));
    } else {
      mostrarSnackbar('Tu navegador bloqueÃ³ el copiado automÃ¡tico.', 'info');
    }
  }

  function seleccionarSugerenciaChat(idx) {
    const lista = (typeof Chatbot !== 'undefined' && Chatbot.SUGERENCIAS_INICIALES) || [];
    const texto = lista[idx];
    if (texto) enviarSugerenciaChat(texto);
  }

  function enviarSugerenciaChat(texto) {
    const input = $('#chat-input');
    if (input) input.value = texto;
    enviarMensajeChat();
  }

  function abrirAjustesChat() {
    const modal = $('#modal-ajustes-chat');
    if (!modal || typeof Chatbot === 'undefined') return;
    const input = $('#input-gemini-api-key');
    const estado = $('#estado-api-key-texto');
    const claveActual = Chatbot.obtenerApiKey();
    if (input) {
      input.type = 'password';
      input.value = claveActual;
    }
    if (estado) {
      estado.textContent = claveActual
        ? 'âœ… Clave configurada. Se usarÃ¡ automÃ¡ticamente cuando tengas conexiÃ³n a internet.'
        : 'â„¹ï¸ Sin API Key guardada: el chat responde usando el Motor Local Documental Offline.';
    }
    modal.classList.add('abierto');
  }

  function cerrarAjustesChat() {
    const modal = $('#modal-ajustes-chat');
    if (modal) modal.classList.remove('abierto');
  }

  function alternarVisibilidadApiKey() {
    const input = $('#input-gemini-api-key');
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
  }

  function guardarApiKeyGemini() {
    const input = $('#input-gemini-api-key');
    if (!input || typeof Chatbot === 'undefined') return;
    const guardada = Chatbot.guardarApiKey(input.value);
    actualizarEstadoChatBadge();
    cerrarAjustesChat();
    if (guardada) {
      mostrarSnackbar('API Key de Gemini guardada correctamente.', 'exito');
    } else {
      mostrarSnackbar('Sin clave API: se mantendrÃ¡ el Motor Local Documental.', 'info');
    }
  }

  function limpiarApiKeyGemini() {
    if (typeof Chatbot === 'undefined') return;
    Chatbot.guardarApiKey('');
    const input = $('#input-gemini-api-key');
    if (input) input.value = '';
    const estado = $('#estado-api-key-texto');
    if (estado) {
      estado.textContent = 'â„¹ï¸ API Key eliminada. Modo Local Documental activo.';
    }
    actualizarEstadoChatBadge();
    mostrarSnackbar('API Key eliminada.', 'info');
  }

  function iniciarDesdeChat(tipoActa) {
    navegarA('actas');
    setTimeout(() => iniciarGeneracionActa(tipoActa), 300);
  }

  /* =========================================================
     PANTALLA: PERFIL / LICENCIA
     ========================================================= */
  function renderizarPerfil() {
    const container = $('#pantalla-perfil');
    if (!container) return;

    const cfg = DB.Config.obtener();
    const licInfo = Licencias.obtenerInfo();
    const diasRestantes = Licencias.diasRestantes();

    const licBadge = licInfo.tipo === 'prueba'
      ? '<span class="badge badge-prueba">VersiÃ³n de Prueba (7 dÃ­as)</span>'
      : '<span class="badge badge-anual">Licencia Anual</span>';

    container.innerHTML = `
<h2 style="font-size:1.1rem;font-weight:800;color:var(--color-primario);margin-bottom:20px;">Mi Perfil</h2>

<div class="perfil-seccion">
  <div class="perfil-seccion-titulo">InformaciÃ³n Institucional</div>

  ${cfg.escudo ? `
  <div style="text-align:center;margin-bottom:16px;">
    <img src="${cfg.escudo}" alt="Escudo" style="width:80px;height:80px;object-fit:contain;border-radius:12px;border:2px solid #e2e8f0;">
  </div>` : ''}

  ${[
    ['ðŸ«', 'InstituciÃ³n', cfg.nombre || 'â€”'],
    ['ðŸ“', 'Estado / Municipio', cfg.estado ? cfg.estado + (cfg.municipio ? ', Municipio ' + cfg.municipio : '') : 'â€”'],
    ['ðŸ”‘', 'CÃ³digo DEA', cfg.codigoDEA || 'â€”'],
    ['ðŸ“‹', 'RIF', cfg.rif || 'â€”'],
  ].map(([icono, label, valor]) => `
  <div class="perfil-item">
    <div class="item-icono">${icono}</div>
    <div class="item-info">
      <div class="item-label">${label}</div>
      <div class="item-valor">${valor}</div>
    </div>
  </div>`).join('')}
</div>

<div class="perfil-seccion">
  <div class="perfil-seccion-titulo">Defensor(a) Escolar</div>
  ${[
    ['ðŸ‘¤', 'Nombre Completo', cfg.defensorNombre || 'â€”'],
    ['ðŸªª', 'CÃ©dula de Identidad', cfg.defensorCedula ? 'V-' + cfg.defensorCedula : 'â€”'],
  ].map(([icono, label, valor]) => `
  <div class="perfil-item">
    <div class="item-icono">${icono}</div>
    <div class="item-info">
      <div class="item-label">${label}</div>
      <div class="item-valor">${valor}</div>
    </div>
  </div>`).join('')}
</div>

<div class="perfil-seccion">
  <div class="perfil-seccion-titulo">Licencia</div>
  <div class="perfil-item">
    <div class="item-icono">ðŸ”</div>
    <div class="item-info">
      <div class="item-label">Tipo de Licencia</div>
      <div class="item-valor">${licBadge}</div>
    </div>
  </div>
  <div class="perfil-item">
    <div class="item-icono">ðŸ“…</div>
    <div class="item-info">
      <div class="item-label">Fecha de ActivaciÃ³n</div>
      <div class="item-valor">${Licencias.formatearFecha(licInfo.inicio)}</div>
    </div>
  </div>
  <div class="perfil-item">
    <div class="item-icono">â°</div>
    <div class="item-info">
      <div class="item-label">Fecha de Vencimiento</div>
      <div class="item-valor">${Licencias.formatearFecha(licInfo.fin)} <span style="color:${diasRestantes < 30 ? 'var(--color-peligro)' : 'var(--color-exito)'};font-size:0.8rem;">(${diasRestantes} dÃ­as)</span></div>
    </div>
  </div>

  ${licInfo.tipo === 'prueba' ? `
  <div class="form-grupo mt-12">
    <label class="form-label">Activar Licencia Anual</label>
    <input class="form-control" id="input-activar-anual-perfil" placeholder="Ingresa tu cÃ³digo de licencia" style="text-transform:uppercase;letter-spacing:1px;" onkeydown="if(event.key==='Enter')UI.activarDesidePerfil()">
    <button class="btn btn-acento mt-8" onclick="UI.activarDesidePerfil()">ðŸ”‘ Activar Licencia Anual</button>
  </div>` : ''}
</div>

<div class="perfil-seccion">
  <div class="perfil-seccion-titulo">Modo Offline y Base Legal Ligera</div>
  <div class="perfil-item">
    <div class="item-icono">ðŸ“¡</div>
    <div class="item-info">
      <div class="item-label">Estado de ConexiÃ³n</div>
      <div class="item-valor" id="perfil-estado-red">${EstadoRed.online
        ? '<span style="color:#059669;font-weight:700;">ðŸŸ¢ Online (ConexiÃ³n disponible)</span>'
        : '<span style="color:#d97706;font-weight:700;">ðŸŸ  Offline (Trabajando sin internet)</span>'}</div>
    </div>
  </div>
  ${window.BaseLegal ? (() => {
    const bl = window.BaseLegal.resumenEstadisticas();
    return `
  <div class="perfil-item">
    <div class="item-icono">ðŸ“š</div>
    <div class="item-info">
      <div class="item-label">Documentos Legales Comprimidos</div>
      <div class="item-valor">${bl.totalRegistros} artÃ­culos y reglas (${bl.lopnnaCount} LOPNNA Â· ${bl.loeCount} LOE Â· ${bl.redaccionCount} RedacciÃ³n)</div>
      <div style="font-size:0.76rem;color:var(--color-texto-claro);margin-top:2px;">Optimizado de ${bl.totalOriginalMB} MB PDF a ${bl.pesoLocalKB} KB en memoria local</div>
    </div>
  </div>`;
  })() : ''}
  <button class="btn btn-outline mt-8" onclick="UI.abrirBibliotecaLegal()">ðŸ“š Consultar Base Legal Offline</button>
</div>

<div class="perfil-seccion">
  <div class="perfil-seccion-titulo">Respaldo y Acciones</div>
  <button class="btn btn-primario mb-12" onclick="UI.mostrarConfigInstitucional(false)">âš™ï¸ Editar ConfiguraciÃ³n Institucional</button>
  <button class="btn btn-outline mb-12" onclick="UI.exportarRespaldoExpedientes()">ðŸ’¾ Exportar Respaldo de Expedientes</button>
  <button class="btn btn-outline mb-12" onclick="UI.abrirImportarRespaldo()">ðŸ“¥ Importar Respaldo de Expedientes</button>
  <button class="btn btn-outline" style="color:var(--color-peligro);border-color:var(--color-peligro);" onclick="UI.confirmarBorradoDatos()">ðŸ—‘ï¸ Eliminar Todos los Datos</button>
</div>

<div style="text-align:center;padding:20px 0;color:var(--color-texto-claro);font-size:0.78rem;">
  DefensorÃ­a Escolar ProÂ® v1.0<br>
  Desarrollado para Docentes Defensores de Venezuela<br>
  <a href="https://t.me" style="color:var(--color-secundario);">Contacto y soporte â†’</a>
</div>`;
  }

  function activarDesidePerfil() {
    const input = $('#input-activar-anual-perfil');
    if (!input) return;
    const codigo = input.value.trim();
    if (!codigo) {
      mostrarSnackbar('Por favor ingresa tu cÃ³digo de licencia.', 'error');
      return;
    }
    const resultado = Licencias.activar(codigo);
    if (resultado.ok) {
      mostrarSnackbar('ðŸŽ‰ Licencia Anual activada exitosamente.', 'exito', 4000);
      actualizarBannerPrueba();
      renderizarInicio();
      renderizarPerfil();
    } else {
      mostrarSnackbar(resultado.mensaje, 'error');
    }
  }

  function confirmarBorradoDatos() {
    if (!confirm('âš ï¸ Â¿EstÃ¡s ABSOLUTAMENTE SEGURO? Se eliminarÃ¡n TODOS los expedientes, actas y configuraciÃ³n. Esta acciÃ³n es IRREVERSIBLE.')) return;
    if (!confirm('Segunda confirmaciÃ³n: Â¿Deseas eliminar todos los datos permanentemente?')) return;

    // Mantener licencia, borrar el resto
    const keysLic = ['dep_lic_tipo', 'dep_lic_inicio', 'dep_lic_fin', 'dep_activado', 'dep_ultima_apertura'];
    const backupLic = {};
    keysLic.forEach(k => {
      const val = localStorage.getItem(k);
      if (val !== null) backupLic[k] = val;
    });

    localStorage.clear();

    Object.entries(backupLic).forEach(([k, val]) => localStorage.setItem(k, val));

    mostrarSnackbar('Datos eliminados. La licencia se conservÃ³.', 'info', 4000);
    setTimeout(() => verificarEstadoApp(), 1000);
  }

  /* =========================================================
     CONFIGURACIÃ“N INSTITUCIONAL
     ========================================================= */
  function mostrarConfigInstitucional(esInicial) {
    const modal = $('#modal-config');
    if (!modal) return;
    const cfg = DB.Config.obtener();
    window._escudoTemp = undefined;

    modal.querySelector('#config-cuerpo').innerHTML = `
      <div class="form-grupo">
        <label class="form-label">Escudo del Colegio (cuadro LOGOTIPO de las actas)</label>
        <div class="cargador-imagen" onclick="document.getElementById('config-escudo-input').click()">
          <input type="file" id="config-escudo-input" accept="image/*" style="display:none" onchange="UI.cargarEscudo(this)">
          <img id="config-escudo-preview" class="cargador-imagen-preview" ${cfg.escudo ? `src="${cfg.escudo}" style="display:block"` : ''}>
          <span id="config-escudo-icono" class="cargador-imagen-icono" ${cfg.escudo ? 'style="display:none"' : ''}>ðŸ«</span>
          <div id="config-escudo-texto" class="cargador-imagen-texto">${cfg.escudo ? 'Toca para cambiar el escudo' : 'Toca para cargar el escudo del colegio'}</div>
        </div>
        <div id="config-escudo-quitar-wrap" style="margin-top:8px;${cfg.escudo ? '' : 'display:none;'}">
          <button type="button" class="btn btn-xs btn-outline" style="color:var(--color-peligro);border-color:var(--color-peligro);" onclick="UI.quitarEscudo()">ðŸ—‘ï¸ Quitar escudo del colegio</button>
        </div>
        <p style="font-size:0.75rem;color:var(--color-texto-claro);margin-top:6px;">Este escudo se coloca Ãºnicamente en el cuadro LOGOTIPO de las actas y encabezado institucional. El logo de la app en portada y activaciÃ³n es independiente.</p>
      </div>

      <div class="form-grupo">
        <label class="form-label">Nombre de la InstituciÃ³n <span class="requerido">*</span></label>
        <input class="form-control" id="config-nombre" placeholder="Ej: U.E. Nombre del Plantel" value="${escaparHTML(cfg.nombre)}">
      </div>

      <div class="form-fila">
        <div class="form-grupo">
          <label class="form-label">Estado <span class="requerido">*</span></label>
          <select class="form-control" id="config-estado">
            <option value="">Seleccionar...</option>
            ${['Amazonas','AnzoÃ¡tegui','Apure','Aragua','Barinas','BolÃ­var','Carabobo','Cojedes','Delta Amacuro','Dependencias Federales','Distrito Capital','FalcÃ³n','GuÃ¡rico','Lara','MÃ©rida','Miranda','Monagas','Nueva Esparta','Portuguesa','Sucre','TÃ¡chira','Trujillo','Vargas','Yaracuy','Zulia'].map(e =>
              `<option value="${e}" ${cfg.estado === e ? 'selected' : ''}>${e}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-grupo">
          <label class="form-label">Municipio <span class="requerido">*</span></label>
          <input class="form-control" id="config-municipio" placeholder="Nombre del municipio" value="${escaparHTML(cfg.municipio)}">
        </div>
      </div>

      <div class="form-fila">
        <div class="form-grupo">
          <label class="form-label">CÃ³digo DEA</label>
          <input class="form-control" id="config-dea" placeholder="CÃ³digo DEA" value="${escaparHTML(cfg.codigoDEA)}">
        </div>
        <div class="form-grupo">
          <label class="form-label">RIF de la InstituciÃ³n</label>
          <input class="form-control" id="config-rif" placeholder="J-00000000-0" value="${escaparHTML(cfg.rif)}">
        </div>
      </div>

      <div class="separador"></div>
      <p style="font-size:0.82rem;font-weight:700;color:var(--color-primario);margin-bottom:12px;">ðŸ‘¤ Defensor(a) Escolar</p>

      <div class="form-grupo">
        <label class="form-label">Nombre Completo del Defensor(a) <span class="requerido">*</span></label>
        <input class="form-control" id="config-defensor-nombre" placeholder="Nombre y apellidos completos" value="${escaparHTML(cfg.defensorNombre)}">
      </div>
      <div class="form-grupo">
        <label class="form-label">CÃ©dula de Identidad</label>
        <input class="form-control" id="config-defensor-cedula" placeholder="00000000" value="${escaparHTML(cfg.defensorCedula)}">
      </div>

      <button class="btn btn-primario mt-16" onclick="UI.guardarConfig()">
        ðŸ’¾ ${esInicial ? 'Guardar y Comenzar' : 'Guardar Cambios'}
      </button>
    `;

    modal.classList.add('visible');

    if (esInicial) {
      modal.querySelector('.config-subtitulo').textContent = 'Configura los datos de tu instituciÃ³n para comenzar.';
    } else {
      modal.querySelector('.config-subtitulo').textContent = 'Edita los datos de tu instituciÃ³n.';
    }
  }

  function ocultarConfigInstitucional() {
    window._escudoTemp = undefined;
    const modal = $('#modal-config');
    if (modal) modal.classList.remove('visible');
  }

  function cargarEscudo(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      mostrarSnackbar('La imagen es demasiado grande. MÃ¡ximo 2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = $('#config-escudo-preview');
      const icono = $('#config-escudo-icono');
      const texto = $('#config-escudo-texto');
      const quitarWrap = $('#config-escudo-quitar-wrap');
      if (preview) {
        preview.src = e.target.result;
        preview.style.display = 'block';
      }
      if (icono) icono.style.display = 'none';
      if (texto) texto.textContent = 'Toca para cambiar el escudo';
      if (quitarWrap) quitarWrap.style.display = 'block';
      window._escudoTemp = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function quitarEscudo() {
    const preview = $('#config-escudo-preview');
    const icono = $('#config-escudo-icono');
    const texto = $('#config-escudo-texto');
    const quitarWrap = $('#config-escudo-quitar-wrap');
    const input = $('#config-escudo-input');
    if (preview) {
      preview.removeAttribute('src');
      preview.style.display = 'none';
    }
    if (icono) icono.style.display = 'block';
    if (texto) texto.textContent = 'Toca para cargar el escudo del colegio';
    if (quitarWrap) quitarWrap.style.display = 'none';
    if (input) input.value = '';
    window._escudoTemp = '';
  }

  function guardarConfig() {
    const escudoActual = DB.Config.obtener().escudo || '';
    const escudoFinal = window._escudoTemp !== undefined ? window._escudoTemp : escudoActual;
    const datos = {
      escudo:         escudoFinal,
      nombre:         $('#config-nombre')?.value.trim() || '',
      estado:         $('#config-estado')?.value || '',
      municipio:      $('#config-municipio')?.value.trim() || '',
      codigoDEA:      $('#config-dea')?.value.trim() || '',
      rif:            $('#config-rif')?.value.trim() || '',
      defensorNombre: $('#config-defensor-nombre')?.value.trim() || '',
      defensorCedula: $('#config-defensor-cedula')?.value.trim() || '',
    };

    if (!datos.nombre || !datos.defensorNombre) {
      mostrarSnackbar('El nombre de la instituciÃ³n y del defensor(a) son obligatorios.', 'error');
      return;
    }

    DB.Config.guardar(datos);
    window._escudoTemp = undefined;
    ocultarConfigInstitucional();
    actualizarHeader();
    mostrarSnackbar('ConfiguraciÃ³n guardada exitosamente.', 'exito');
    renderizarInicio();
    if (Estado.pantallaActual === 'perfil') renderizarPerfil();
  }

  /* =========================================================
     MODALES GENÃ‰RICOS
     ========================================================= */
  function abrirModal(id) {
    const el = $(`#${id}`);
    if (el) {
      el.classList.add('abierto');
      document.body.style.overflow = 'hidden';
    }
  }

  function cerrarModal(id) {
    const el = $(`#${id}`);
    if (el) {
      el.classList.remove('abierto');
      setTimeout(() => {
        if (!el.classList.contains('abierto')) {
          el.remove();
        }
      }, 350);
      document.body.style.overflow = '';
    }
  }

  /* =========================================================
     BIBLIOTECA LEGAL OFFLINE COMPRIMIDA
     ========================================================= */
  function abrirBibliotecaLegal(filtroInicial = 'todas') {
    const modal = $('#modal-base-legal');
    if (!modal) return;
    EstadoRed.fuenteLegal = filtroInicial;

    const sub = $('#legal-modal-subtitulo');
    if (sub && window.BaseLegal) {
      const s = window.BaseLegal.resumenEstadisticas();
      sub.textContent = `${s.totalRegistros} artÃ­culos y reglas Â· ${s.totalOriginalMB} MB PDF â†’ ${s.pesoLocalKB} KB offline`;
    }

    const input = $('#input-busqueda-legal');
    if (input) input.value = '';

    actualizarBotonesFiltroLegal();
    buscarBibliotecaLegal();
    modal.classList.add('abierto');
    if (input) setTimeout(() => input.focus(), 80);
  }

  function cerrarBibliotecaLegal() {
    const modal = $('#modal-base-legal');
    if (modal) modal.classList.remove('abierto');
  }

  function actualizarBotonesFiltroLegal() {
    document.querySelectorAll('.legal-filtro-btn').forEach(btn => {
      btn.classList.toggle('activo', btn.dataset.fuente === EstadoRed.fuenteLegal);
    });
  }

  function filtrarBibliotecaLegal(fuente) {
    EstadoRed.fuenteLegal = fuente || 'todas';
    actualizarBotonesFiltroLegal();
    buscarBibliotecaLegal();
  }

  function buscarBibliotecaLegal() {
    const contenedor = $('#legal-modal-resultados');
    if (!contenedor) return;

    if (!window.BaseLegal) {
      contenedor.innerHTML = '<div class="legal-item-card">Base legal local no cargada.</div>';
      return;
    }

    const input = $('#input-busqueda-legal');
    const q = input ? input.value.trim() : '';
    const fuente = EstadoRed.fuenteLegal;
    const lista = q
      ? window.BaseLegal.buscar(q, fuente, 25)
      : (fuente === 'todas'
          ? window.BaseLegal.buscar('', 'todas', 12)
          : window.BaseLegal.listarPorFuente(fuente));

    if (!lista.length) {
      contenedor.innerHTML = `<div class="legal-item-card" style="text-align:center;color:var(--color-texto-claro);">No se encontraron coincidencias para "${escaparHTML(q)}". Prueba con otro tÃ©rmino (ej. <em>Art. 80</em>, <em>disciplina</em>, <em>citaciÃ³n</em>, <em>conectores</em>).</div>`;
      return;
    }

    contenedor.innerHTML = lista.map(item => `
<div class="legal-item-card">
  <div class="legal-item-top">
    <span class="legal-item-codigo">${escaparHTML(item.id)}</span>
    <span class="legal-item-fuente ${escaparHTML(item.fuente)}">${escaparHTML(item.fuenteLabel)}</span>
  </div>
  <div class="legal-item-titulo">${escaparHTML(item.titulo)}</div>
  <p class="legal-item-texto">${escaparHTML(item.sintesis)}</p>
</div>`).join('');
  }

  /* =========================================================
     API PÃšBLICA (expuesta como UI)
     ========================================================= */
  window.UI = {
    navegarA,
    irAExpedientesEstado,
    nuevoExpediente,
    guardarExpediente,
    verExpediente,
    cerrarDetalleExpediente,
    editarExpediente,
    eliminarExpediente,
    agregarBitacora,
    cambiarEstadoExpediente,
    filtrarExpedientes,
    filtrarPorEstado,
    filtrarArchivo,
    abrirCarpetaEstudiante,
    cambiarEstadoCarpeta,
    nuevaActaDesdeCarpeta,
    mostrarSelectorTipoActaCarpeta,
    abrirActaGuardada,
    reimprimirActaGuardada,
    desvincularExpedienteActa,
    actualizarPreviewCodigoTemporal,
    confirmarVincularCedula,
    iniciarGeneracionActa,
    previsualizarActa,
    cerrarVistaPrevia,
    guardarActa,
    imprimirActa,
    generarActaDesdeExpediente,
    exportarRespaldoExpedientes,
    abrirImportarRespaldo,
    procesarArchivoRespaldo,
    confirmarImportarRespaldo,
    formatearTextoEditor,
    autoAjustarChatInput,
    enviarMensajeChat,
    reiniciarChat,
    copiarMensajeChat,
    seleccionarSugerenciaChat,
    enviarSugerenciaChat,
    iniciarDesdeChat,
    abrirAjustesChat,
    cerrarAjustesChat,
    alternarVisibilidadApiKey,
    guardarApiKeyGemini,
    limpiarApiKeyGemini,
    abrirBibliotecaLegal,
    cerrarBibliotecaLegal,
    filtrarBibliotecaLegal,
    buscarBibliotecaLegal,
    mostrarConfigInstitucional,
    ocultarConfigInstitucional,
    cargarEscudo,
    quitarEscudo,
    guardarConfig,
    activarDesidePerfil,
    confirmarBorradoDatos,
    abrirModal,
    cerrarModal,
  };

  // Funciones globales necesarias para el HTML inline
  window.cerrarModal = cerrarModal;
  window.abrirModal = abrirModal;

  /* =========================================================
     ARRANQUE
     ========================================================= */
  document.addEventListener('DOMContentLoaded', inicializar);

})();

