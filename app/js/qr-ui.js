(function(){
  function initQR(){
    if(document.getElementById('dep-qr-box')) return; const oldCard=document.querySelector('#pantalla-activacion .activacion-card'); if(oldCard){ Array.from(oldCard.children).forEach(el=>{ if(!el.id || el.id.indexOf('msg-error')===-1) el.style.display='none'; }); } const stLic = (window.Licencias && Licencias.verificar) ? Licencias.verificar() : { activa: false }; if (!stLic.activa) { const pa = document.getElementById('pantalla-activacion'); const pp = document.getElementById('app-principal'); if (pa) pa.style.display = 'flex'; if (pp) pp.style.display = 'none'; } else { const pa = document.getElementById('pantalla-activacion'); const pp = document.getElementById('app-principal'); if (pa) pa.style.display = 'none'; if (pp) pp.style.display = 'block'; if (!document.getElementById('dep-fab-admin')) { const fb = document.createElement('button'); fb.id = 'dep-fab-admin'; fb.type = 'button'; fb.textContent = '🔐 QR'; fb.title = 'Panel Administradora QR'; fb.style.cssText = 'position:fixed;bottom:74px;right:12px;z-index:9998;background:#0f172a;color:#fde68a;border:1px solid #f59e0b;border-radius:20px;padding:5px 10px;font-size:0.75rem;font-weight:700;cursor:pointer;opacity:0.85;'; fb.onclick = function(){ const m = document.getElementById('dep-admin-modal'); if (m) m.style.display = 'block'; }; document.body.appendChild(fb); } }
    const st = document.createElement('style');
    st.textContent = '.dep-qr-card{background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.25);border-radius:14px;padding:14px;margin:12px 0;text-align:left;color:#fff}.dep-dev-row{display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,0.28);padding:8px 12px;border-radius:10px;margin:6px 0 10px;font-family:monospace;font-size:1rem;font-weight:700}.dep-mini-btn{background:#f59e0b;color:#111827;border:none;border-radius:8px;padding:6px 10px;font-weight:700;font-size:0.8rem;cursor:pointer}.dep-qr-input{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#111827;font-size:0.92rem;margin-bottom:8px}.dep-qr-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}.dep-btn-cam{background:#10b981;color:#fff;border:none;border-radius:10px;padding:11px 8px;font-weight:700;font-size:0.85rem;cursor:pointer}.dep-btn-gal{background:#3b82f6;color:#fff;border:none;border-radius:10px;padding:11px 8px;font-weight:700;font-size:0.85rem;cursor:pointer;text-align:center;display:block}#dep-cam-wrap{display:none;margin-top:10px;text-align:center;background:#000;border-radius:12px;padding:8px}#dep-cam-video{width:100%;max-height:220px;border-radius:8px}#dep-admin-modal{display:none;position:fixed;inset:0;background:rgba(15,23,42,0.9);z-index:99999;overflow-y:auto;padding:16px}.dep-admin-box{max-width:420px;margin:20px auto;background:#fff;color:#1e293b;border-radius:18px;padding:20px}.dep-admin-box label{display:block;font-size:0.82rem;font-weight:700;color:#475569;margin:8px 0 4px}.dep-admin-box input,.dep-admin-box select{width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:0.95rem}#dep-qr-render{margin:14px auto;display:none;flex-direction:column;align-items:center;padding:14px;background:#f8fafc;border:2px dashed #94a3b8;border-radius:12px}';
    document.head.appendChild(st);

    function getUniqueDev(){ if(window.Licencias&&Licencias.obtenerDeviceId) return Licencias.obtenerDeviceId(); let id=localStorage.getItem('dep_device_unique_id_v1'); if(!id){ const ch='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let a='',b=''; for(let i=0;i<4;i++){a+=ch[Math.floor(Math.random()*ch.length)];b+=ch[Math.floor(Math.random()*ch.length)];} id='DEP-'+a+'-'+b; localStorage.setItem('dep_device_unique_id_v1',id); } return id; } const devId = getUniqueDev();
    const box = document.createElement('div');
    box.id = 'dep-qr-box';
    box.className = 'dep-qr-card';
    box.innerHTML =
      '<div style="font-size:0.82rem;opacity:0.9">ID Único de este Dispositivo (envíalo a la Administradora):</div>' +
      '<div class="dep-dev-row"><span>' + devId + '</span><button type="button" class="dep-mini-btn" id="dep-copy-dev">📋 Copiar ID</button></div>' +
      '<input type="text" id="dep-qr-nombre" class="dep-qr-input" placeholder="Tu Nombre y Apellido"/>' +
      '<input type="text" id="dep-qr-cedula" class="dep-qr-input" placeholder="Tu Número de Cédula (solo números)" inputmode="numeric"/>' +
      '<div class="dep-qr-grid">' +
        '<button type="button" class="dep-btn-cam" id="dep-btn-cam">📷 Escanear QR</button>' +
        '<label class="dep-btn-gal">🖼️ Subir Foto QR<input type="file" id="dep-file-qr" accept="image/*" style="display:none"/></label>' +
      '</div>' +
      '<div id="dep-cam-wrap"><video id="dep-cam-video" playsinline></video><button type="button" class="dep-mini-btn" id="dep-cam-stop" style="margin-top:6px;background:#ef4444;color:#fff">Cerrar Cámara</button></div>' +
      '<div style="margin-top:10px;text-align:right"><button type="button" id="dep-open-admin" style="background:none;border:none;color:#fde68a;font-size:0.8rem;text-decoration:underline;cursor:pointer">🔐 Panel Administradora (QR)</button></div>';

    const target = document.getElementById('msg-error-activacion') || document.getElementById('msg-error-renovacion');
    if (target && target.parentNode) target.parentNode.insertBefore(box, target);

    const modal = document.createElement('div');
    modal.id = 'dep-admin-modal';
    modal.innerHTML =
      '<div class="dep-admin-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">🔐 Generador de Licencia QR</h3><button type="button" id="dep-close-admin" style="border:none;background:#e2e8f0;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer">✕</button></div>' +
        '<label>Clave Maestra</label><input type="password" id="adm-clave" placeholder="Clave maestra"/>' +
        '<label>Nombre del Docente</label><input type="text" id="adm-nombre" placeholder="Ej. Prof. María Pérez"/>' +
        '<label>Cédula</label><input type="text" id="adm-cedula" placeholder="Ej. 14567890" inputmode="numeric"/>' +
        '<label>ID del Dispositivo</label><input type="text" id="adm-device" placeholder="Ej. DEP-8492-A3" style="text-transform:uppercase;font-family:monospace"/>' +
        '<label>Vigencia</label><select id="adm-dias"><option value="365">Plan Anual (365 días)</option><option value="7">Prueba Única (7 días)</option><option value="365">Transferencia Equipo (365 días)</option></select>' +
        '<button type="button" id="adm-generar-btn" style="width:100%;margin-top:12px;background:#0f172a;color:#fff;border:none;border-radius:10px;padding:12px;font-weight:700;cursor:pointer">✨ Generar QR Único</button>' +
        '<div id="adm-msg" style="color:#dc2626;font-size:0.84rem;margin-top:8px;font-weight:600"></div>' +
        '<div id="dep-qr-render"></div>' +
        '<button type="button" id="adm-descargar-btn" style="display:none;width:100%;margin-top:8px;background:#10b981;color:#fff;border:none;border-radius:10px;padding:11px;font-weight:700;cursor:pointer">⬇️ Descargar QR para WhatsApp</button>' +
      '</div>';
    document.body.appendChild(modal);
    document.getElementById('dep-copy-dev').onclick = function(){
      if (navigator.clipboard) navigator.clipboard.writeText(devId);
      const b = document.getElementById('dep-copy-dev');
      b.textContent = '✅ ¡Copiado!';
      setTimeout(function(){ b.textContent = '📋 Copiar ID'; }, 2000);
    };

    function procesarQR(raw){
      const nom = document.getElementById('dep-qr-nombre').value.trim();
      const ced = document.getElementById('dep-qr-cedula').value.trim();
      const res = Licencias.activarConQR(raw, ced, nom);
      const err = document.getElementById('msg-error-activacion') || document.getElementById('msg-error-renovacion');
      if (res.ok) {
        if (err) { err.style.color = '#6ee7b7'; err.textContent = '✅ ¡Activado! ' + res.docente; }
        setTimeout(function(){ location.reload(); }, 900);
      } else if (err) {
        err.style.color = '#fca5a5';
        err.textContent = '❌ ' + res.mensaje;
      }
    }

    document.getElementById('dep-file-qr').onchange = function(e){
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = function(){
        const errLoad = document.getElementById('msg-error-activacion') || document.getElementById('msg-error-renovacion'); if(errLoad){ errLoad.style.color='#fde68a'; errLoad.textContent='⏳ Leyendo imagen QR...'; } const intentos = [550, 340];
        let encontrado = null;
        for (let i = 0; i < intentos.length; i++) {
          const w = Math.min(img.width, intentos[i]);
          const h = Math.round(img.height * (w / img.width));
          const c = document.createElement('canvas');
          c.width = w + 40; c.height = h + 40;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 20, 20, w, h);
          const d = ctx.getImageData(0, 0, c.width, c.height);
          const code = window.jsQR ? jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' }) : null;
          if (code && code.data) { encontrado = code.data; break; }
        }
        if (encontrado) procesarQR(encontrado);
        else { const err = document.getElementById('msg-error-activacion') || document.getElementById('msg-error-renovacion'); if (err) { err.style.color = '#fca5a5'; err.textContent = '❌ No se detectó QR en esa foto. Pide que te la envíen como Documento o usa Escanear QR.'; } }
      };
      img.src = URL.createObjectURL(f);
    };

    let stCam = null, raf = null;
    function stopCam(){
      if (raf) cancelAnimationFrame(raf);
      if (stCam) stCam.getTracks().forEach(function(t){ t.stop(); });
      stCam = null;
      document.getElementById('dep-cam-wrap').style.display = 'none';
    }
    document.getElementById('dep-cam-stop').onclick = stopCam;

    document.getElementById('dep-btn-cam').onclick = async function(){
      try {
        stCam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = document.getElementById('dep-cam-video');
        v.srcObject = stCam;
        await v.play();
        document.getElementById('dep-cam-wrap').style.display = 'block';
        const c = document.createElement('canvas'), ctx = c.getContext('2d');
        function tick(){
          if (!stCam) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            c.width = v.videoWidth; c.height = v.videoHeight;
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const d = ctx.getImageData(0, 0, c.width, c.height);
            const code = window.jsQR ? jsQR(d.data, d.width, d.height) : null;
            if (code && code.data) { stopCam(); procesarQR(code.data); return; }
          }
          raf = requestAnimationFrame(tick);
        }
        raf = requestAnimationFrame(tick);
      } catch (_) {
        const err = document.getElementById('msg-error-activacion');
        if (err) err.textContent = '⚠️ Usa el botón Subir Foto QR.';
      }
    };

    document.getElementById('dep-open-admin').onclick = function(){ modal.style.display = 'block'; };
    document.getElementById('dep-close-admin').onclick = function(){ modal.style.display = 'none'; };

    document.getElementById('adm-generar-btn').onclick = function(){
      const cl = document.getElementById('adm-clave').value.trim();
      const nm = document.getElementById('adm-nombre').value.trim();
      const ci = document.getElementById('adm-cedula').value.trim();
      const dv = document.getElementById('adm-device').value.trim().toUpperCase();
      const ds = document.getElementById('adm-dias').value;
      const msg = document.getElementById('adm-msg');
      const rd = document.getElementById('dep-qr-render');
      const dl = document.getElementById('adm-descargar-btn');

      if (cl !== 'Lorita.5') { msg.textContent = '❌ Clave maestra incorrecta.'; return; }
      if (!nm || !ci || !dv) { msg.textContent = '⚠️ Completa todos los campos.'; return; }
      msg.textContent = '';

      const pay = Licencias.generarPayloadQR({ nombre: nm, cedula: ci, deviceId: dv, dias: ds });
      rd.innerHTML = '';
      rd.style.display = 'flex';
      new QRCode(rd, { text: pay, width: 260, height: 260, correctLevel: QRCode.CorrectLevel.L });
      const p = document.createElement('div');
      p.style.cssText = 'margin-top:8px;font-size:0.8rem;color:#0f172a;text-align:center;font-weight:700';
      p.innerHTML = nm + ' · CI: ' + ci + '<br>Equipo: ' + dv + ' · ' + ds + ' días';
      rd.appendChild(p);
      dl.style.display = 'block';

      dl.onclick = function(){
        const q = rd.querySelector('canvas');
        if (!q) return;
        const o = document.createElement('canvas');
        o.width = 360; o.height = 410;
        const c = o.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, 360, 410);
        c.drawImage(q, 50, 25, 260, 260);
        c.fillStyle = '#0f172a'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center';
        c.fillText('DEFENSORÍA ESCOLAR PRO', 180, 310);
        c.font = '12px sans-serif';
        c.fillText(nm, 180, 334);
        c.fillText('CI: ' + ci + ' | ' + ds + ' días', 180, 355);
        c.fillText('Equipo: ' + dv, 180, 376);
        const a = document.createElement('a');
        a.download = 'QR_' + ci + '_' + dv + '.png';
        a.href = o.toDataURL('image/png');
        a.click();
      };
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initQR);
  else initQR();
})();