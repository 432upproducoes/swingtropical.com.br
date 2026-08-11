(function () {
  const $ = (id) => document.getElementById(id);

  let currentConfig = {};
  let sessionUser = null;
  let myAdminRow = null;
  let isSuper = false;

  // -------------------- helpers --------------------
  function supa() {
    // seu config.js expõe supabase via getter
    const c = window.SwingTropicalConfig?.supabase;
    if (!c) throw new Error("Supabase não carregou (SwingTropicalConfig.supabase indefinido).");
    return c;
  }

  function show(id) { $(id)?.classList.remove("hidden"); }
  function hide(id) { $(id)?.classList.add("hidden"); }

  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function setText(id, msg) { const el = $(id); if (el) el.textContent = msg || ""; }
  const setLoginMsg = (m) => setText("loginHelp", m);
  const setPendingMsg = (m) => setText("pendingMsg", m);
  const setConfigMsg = (m) => setText("configMsg", m);

  function uuid() {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function setBtnLoading(btn, loading, text = "Enviando...") {
    if (!btn) return () => {};
    const old = btn.textContent;
    btn.disabled = !!loading;
    btn.textContent = loading ? text : old;
    return () => { btn.disabled = false; btn.textContent = old; };
  }

  // -------------------- login tabs --------------------
  function wireLoginTabs() {
    const tabPassword = $("tabPassword");
    const tabMagic = $("tabMagic");
    const panelPassword = $("panelPassword");
    const panelMagic = $("panelMagic");

    tabPassword?.addEventListener("click", () => {
      tabPassword.classList.add("active");
      tabMagic?.classList.remove("active");
      if (panelPassword) panelPassword.style.display = "block";
      if (panelMagic) panelMagic.style.display = "none";
      setLoginMsg("");
    });

    tabMagic?.addEventListener("click", () => {
      tabMagic.classList.add("active");
      tabPassword?.classList.remove("active");
      if (panelPassword) panelPassword.style.display = "none";
      if (panelMagic) panelMagic.style.display = "block";
      setLoginMsg("");
    });
  }

  // -------------------- admin tabs --------------------
  function setupAdminTabs() {
    const tabs = document.querySelectorAll(".nav-tab");
    const contents = document.querySelectorAll(".tab-content");
    if (!tabs.length || !contents.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const tabName = tab.getAttribute("data-tab");
        tabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");

        contents.forEach((c) => c.classList.remove("active"));
        const target = document.getElementById(`tab-${tabName}`);
        if (target) target.classList.add("active");

        // lazy loads
        if (tabName === "leads") loadLeads();
        if (tabName === "config") renderFaviconBox(); // garante UI do favicon
      });
    });
  }

  // -------------------- auth --------------------
  async function getSessionUser() {
    const { data, error } = await supa().auth.getSession();
    if (error) throw error;
    return data?.session?.user || null;
  }

  async function getMyAdminRow(userId) {
    const { data, error } = await supa()
      .from("allowed_admins")
      .select("user_id, is_super, email, created_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) return null;
    return data || null;
  }

  async function doLoginPassword(userRaw, password) {
    const u = String(userRaw || "").trim();
    const email = u.includes("@") ? u : `${u}@swingtropical.local`;
    const { error } = await supa().auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async function doLoginMagic(email) {
    const e = String(email || "").trim();
    const emailRedirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supa().auth.signInWithOtp({
      email: e,
      options: { emailRedirectTo },
    });
    if (error) throw error;
  }

  async function requestAccess() {
    if (!sessionUser?.id) return;
    setPendingMsg("Enviando solicitação...");
    const { error } = await supa().from("admin_requests").upsert({
      user_id: sessionUser.id,
      email: sessionUser.email || null,
    });
    if (error) return setPendingMsg("❌ Erro: " + error.message);
    setPendingMsg("✅ Solicitação enviada! Aguarde aprovação do SuperAdmin.");
  }

  async function logout() {
    await supa().auth.signOut();
    location.href = window.location.pathname + "?v=" + Date.now();
  }

  function previewSite() { window.open("/", "_blank"); }

  // -------------------- UI state --------------------
  async function refreshAuthUI() {
    sessionUser = await getSessionUser().catch(() => null);

    if (!sessionUser) {
      show("loginScreen");
      hide("pendingScreen");
      hide("adminPanel");
      return;
    }

    myAdminRow = await getMyAdminRow(sessionUser.id);

    if (!myAdminRow) {
      hide("loginScreen");
      show("pendingScreen");
      hide("adminPanel");
      setText("pendingEmail", sessionUser.email || "(sem email)");
      setPendingMsg("");
      return;
    }

    isSuper = !!myAdminRow.is_super;

    hide("loginScreen");
    hide("pendingScreen");
    show("adminPanel");

    const line = `Logado como: ${sessionUser.email || ""}${isSuper ? " (SuperAdmin)" : ""}`;
    setText("whoami", line);

    await loadAllConfigs();
  }

  // -------------------- image processing (resize/compress) --------------------
  async function loadImageFromFile(file) {
    // createImageBitmap é rápido quando existe
    if (window.createImageBitmap) {
      try { return await createImageBitmap(file); } catch (_) {}
    }
    // fallback via <img>
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = url;
      });
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function drawCover(ctx, img, w, h) {
    const iw = img.width || img.naturalWidth;
    const ih = img.height || img.naturalHeight;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale, dh = ih * scale;
    const dx = (w - dw) / 2, dy = (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function drawContain(ctx, img, w, h) {
    const iw = img.width || img.naturalWidth;
    const ih = img.height || img.naturalHeight;
    const scale = Math.min(w / iw, h / ih);
    const dw = iw * scale, dh = ih * scale;
    const dx = (w - dw) / 2, dy = (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  async function canvasToBlob(canvas, type, quality) {
    const blob = await new Promise((res) => canvas.toBlob(res, type, quality));
    if (!blob) throw new Error("Falha ao comprimir imagem.");
    return blob;
  }

  async function processImage(file, preset) {
    const img = await loadImageFromFile(file);
    const canvas = document.createElement("canvas");
    canvas.width = preset.w;
    canvas.height = preset.h;
    const ctx = canvas.getContext("2d");

    if (preset.background) {
      ctx.fillStyle = preset.background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (preset.circle) {
      const cx = preset.w / 2, cy = preset.h / 2;
      const bw = preset.borderWidth ?? 2;
      const r = Math.min(cx, cy) - bw;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      drawCover(ctx, img, preset.w, preset.h);
      ctx.restore();

      if (bw > 0) {
        ctx.strokeStyle = preset.borderColor || "#ffd000";
        ctx.lineWidth = bw;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      (preset.mode === "contain" ? drawContain : drawCover)(ctx, img, preset.w, preset.h);
    }

    return await canvasToBlob(canvas, preset.type, preset.quality);
  }

  function extForMime(mime) {
    if (mime === "image/png") return "png";
    if (mime === "image/webp") return "webp";
    return "jpg"; // image/jpeg default
  }

  async function uploadBlobToBucket(blob, prefix) {
    const ext = extForMime(blob.type);
    const path = `${prefix}/${uuid()}.${ext}`;
    const { error: upErr } = await supa()
      .storage.from("site-images")
      .upload(path, blob, { upsert: false, contentType: blob.type });
    if (upErr) throw upErr;

    const { data } = supa().storage.from("site-images").getPublicUrl(path);
    return data.publicUrl;
  }

  // presets
  const PRESETS = {
    hero:   { w: 1920, h: 1080, type: "image/jpeg", quality: 0.82, mode: "cover",  background: "#000" },
    gallery:{ w: 1200, h: 800, type: "image/jpeg", quality: 0.82, mode: "cover",  background: "#000" },
    logo:   { w: 900,  h: 900,  type: "image/png",  quality: 0.92, mode: "contain", background: "rgba(0,0,0,0)" },
    fav32:  { w: 32,   h: 32,   type: "image/png",  quality: 0.92, circle:true, background:"#fff", borderColor:"#ffd000", borderWidth: 2 },
    fav180: { w: 180,  h: 180,  type: "image/png",  quality: 0.92, circle:true, background:"#fff", borderColor:"#ffd000", borderWidth: 3 },
  };

  // -------------------- config load/render --------------------
  async function loadAllConfigs() {
    currentConfig = await window.SwingTropicalConfig.load();
    renderImagesEditor();
    renderPackagesEditor();
    renderContactEditor();
    renderTextsEditor();
    // leads só quando abre a aba
  }

  function updatePreview(inputId, imgId) {
    const input = $(inputId);
    const img = $(imgId);
    if (!input || !img) return;
    img.src = input.value || "";
    img.style.display = input.value ? "block" : "none";
  }

  // ---------- IMAGES (hero/logo/gallery add/remove + upload compress) ----------
  function ensureGalleryAddButton() {
    // cria botão se não existir
    if ($("addGalleryBtn")) return;
    const wrap = $("galleryInputs")?.parentElement;
    if (!wrap) return;
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<button class="btn" id="addGalleryBtn" type="button">Adicionar imagem</button>`;
    wrap.appendChild(row);

    $("addGalleryBtn").addEventListener("click", () => {
      const arr = Array.isArray(currentConfig.galleryImages) ? currentConfig.galleryImages : [];
      arr.push("");
      currentConfig.galleryImages = arr;
      renderImagesEditor(); // re-render
    });
  }

  function renderImagesEditor() {
    // hero/logo fields
    $("heroImage").value = currentConfig.heroImage || "";
    $("logoUrl").value = currentConfig.logoUrl || "";
    updatePreview("heroImage", "heroPreview");
    updatePreview("logoUrl", "logoPreview");
    $("heroImage").oninput = () => updatePreview("heroImage", "heroPreview");
    $("logoUrl").oninput = () => updatePreview("logoUrl", "logoPreview");

    // gallery list dynamic
    const gal = $("galleryInputs");
    gal.innerHTML = "";
    const imgs = Array.isArray(currentConfig.galleryImages) ? currentConfig.galleryImages : [];

    imgs.forEach((url, i) => {
      const card = document.createElement("div");
      card.className = "smallCard";
      card.innerHTML = `
        <b>Imagem ${i + 1}</b>
        <input type="url" id="gallery${i}" value="${escapeHtml(url || "")}" placeholder="https://..." />
        <div class="row">
          <input type="file" id="galleryFile${i}" accept="image/*" />
          <button type="button" class="btn" id="galleryUpBtn${i}">Upload</button>
          <button type="button" class="btn danger" id="galleryRmBtn${i}">Remover</button>
        </div>
      `;
      gal.appendChild(card);

      // upload with compress
      card.querySelector(`#galleryUpBtn${i}`)?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        const done = setBtnLoading(btn, true, "Enviando...");
        try {
          const file = $(`galleryFile${i}`)?.files?.[0];
          if (!file) throw new Error("Selecione uma imagem.");
          const blob = await processImage(file, PRESETS.gallery);
          const publicUrl = await uploadBlobToBucket(blob, "gallery");
          $(`gallery${i}`).value = publicUrl;
          done();
          btn.textContent = "OK";
        } catch (err) {
          done();
          alert("❌ Upload falhou: " + (err?.message || err));
        }
      });

      // remove
      card.querySelector(`#galleryRmBtn${i}`)?.addEventListener("click", () => {
        if (!confirm("Remover esta imagem da galeria?")) return;
        const arr = Array.isArray(currentConfig.galleryImages) ? currentConfig.galleryImages : [];
        arr.splice(i, 1);
        currentConfig.galleryImages = arr;
        renderImagesEditor();
      });
    });

    ensureGalleryAddButton();
  }

  async function uploadHero() {
    const file = $("heroFile")?.files?.[0];
    if (!file) return alert("Selecione um arquivo para o Hero.");
    const btn = $("uploadHeroBtn");
    const done = setBtnLoading(btn, true, "Enviando...");
    try {
      const blob = await processImage(file, PRESETS.hero);
      const url = await uploadBlobToBucket(blob, "hero");
      $("heroImage").value = url;
      updatePreview("heroImage", "heroPreview");
      alert("✅ Upload do Hero OK. Agora clique em “Salvar imagens”.");
    } catch (e) {
      alert("❌ Upload falhou: " + (e?.message || e));
    } finally { done(); }
  }

  async function uploadLogo() {
    const file = $("logoFile")?.files?.[0];
    if (!file) return alert("Selecione um arquivo para a Logo.");
    const btn = $("uploadLogoBtn");
    const done = setBtnLoading(btn, true, "Enviando...");
    try {
      const blob = await processImage(file, PRESETS.logo);
      const url = await uploadBlobToBucket(blob, "logo");
      $("logoUrl").value = url;
      updatePreview("logoUrl", "logoPreview");
      alert("✅ Upload da Logo OK. Agora clique em “Salvar imagens”.");
    } catch (e) {
      alert("❌ Upload falhou: " + (e?.message || e));
    } finally { done(); }
  }

  async function saveImages() {
    currentConfig.heroImage = $("heroImage").value || "";
    currentConfig.logoUrl = $("logoUrl").value || "";

    // pega todos os inputs galleryN existentes (lista dinâmica)
    const urls = [];
    const gal = $("galleryInputs");
    gal.querySelectorAll('input[type="url"][id^="gallery"]').forEach(inp => {
      urls.push(inp.value || "");
    });
    currentConfig.galleryImages = urls;

    await window.SwingTropicalConfig.save(currentConfig);
  }

  // ---------- PACKAGES (add/remove) ----------
  function ensurePackagesAddButton() {
    if ($("addPackageBtn")) return;
    const wrap = $("packagesContainer")?.parentElement;
    if (!wrap) return;
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<button class="btn" id="addPackageBtn" type="button">Adicionar pacote</button>`;
    wrap.insertBefore(row, $("packagesContainer"));
    $("addPackageBtn").addEventListener("click", () => {
      const arr = Array.isArray(currentConfig.packages) ? currentConfig.packages : [];
      const nextId = arr.length ? Math.max(...arr.map(p => Number(p.id || 0))) + 1 : 1;
      arr.push({
        id: nextId,
        active: true,
        name: "Novo pacote",
        price: "0",
        badge: "",
        description: "",
        items: ["Item 1"]
      });
      currentConfig.packages = arr;
      renderPackagesEditor();
    });
  }

  function renderPackagesEditor() {
    const cont = $("packagesContainer");
    cont.innerHTML = "";
    const packs = Array.isArray(currentConfig.packages) ? currentConfig.packages : [];

    packs.forEach((p, idx) => {
      const card = document.createElement("div");
      card.className = "smallCard";
      card.innerHTML = `
        <div class="row" style="justify-content:space-between; flex-wrap:wrap;">
          <b style="margin:0;">Pacote ${idx + 1}</b>
          <button type="button" class="btn danger" data-rm>Remover</button>
        </div>

        <label class="check">
          <input type="checkbox" data-active ${p.active ? "checked" : ""} />
          Ativo
        </label>

        <label>Nome</label>
        <input type="text" data-name value="${escapeHtml(p.name || "")}"/>

        <label>Preço</label>
        <input type="number" data-price value="${escapeHtml(p.price ?? "")}"/>

        <label>Badge</label>
        <input type="text" data-badge value="${escapeHtml(p.badge || "")}"/>

        <label>Descrição</label>
        <input type="text" data-desc value="${escapeHtml(p.description || "")}"/>

        <label>Itens (1 por linha)</label>
        <textarea data-items rows="4">${escapeHtml((p.items || []).join("\n"))}</textarea>
      `;

      card.querySelector("[data-rm]")?.addEventListener("click", () => {
        if (!confirm("Remover este pacote?")) return;
        const arr = Array.isArray(currentConfig.packages) ? currentConfig.packages : [];
        arr.splice(idx, 1);
        currentConfig.packages = arr;
        renderPackagesEditor();
      });

      cont.appendChild(card);
    });

    ensurePackagesAddButton();
  }

  async function savePackages() {
    const cont = $("packagesContainer");
    const cards = [...cont.querySelectorAll(".smallCard")];
    const arr = [];
    cards.forEach((card, i) => {
      const old = (currentConfig.packages || [])[i] || {};
      arr.push({
        id: old.id ?? (i + 1),
        active: !!card.querySelector("[data-active]")?.checked,
        name: card.querySelector("[data-name]")?.value || "",
        price: String(card.querySelector("[data-price]")?.value || "0"),
        badge: card.querySelector("[data-badge]")?.value || "",
        description: card.querySelector("[data-desc]")?.value || "",
        items: String(card.querySelector("[data-items]")?.value || "")
          .split("\n").map(s => s.trim()).filter(Boolean)
      });
    });
    currentConfig.packages = arr;
    await window.SwingTropicalConfig.save(currentConfig);
  }

  // ---------- CONTACT ----------
  function renderContactEditor() {
    $("whatsapp").value = currentConfig.whatsapp || "";
    $("email").value = currentConfig.email || "";
    $("instagram").value = currentConfig.instagram || "";
  }

  async function saveContact() {
    currentConfig.whatsapp = $("whatsapp").value || "";
    currentConfig.email = $("email").value || "";
    currentConfig.instagram = $("instagram").value || "";
    await window.SwingTropicalConfig.save(currentConfig);
  }

  function testWhatsApp() {
    const n = String($("whatsapp")?.value || "").replace(/\D/g, "");
    window.open(`https://wa.me/${n}?text=Teste%20do%20painel`, "_blank");
  }

  // ---------- TEXTS + TESTIMONIALS add/remove ----------
  function ensureTestimonialsAddButton() {
    if ($("addTestimonialBtn")) return;
    const wrap = $("testimonialsContainer")?.parentElement;
    if (!wrap) return;
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<button class="btn" id="addTestimonialBtn" type="button">Adicionar depoimento</button>`;
    wrap.insertBefore(row, $("testimonialsContainer"));
    $("addTestimonialBtn").addEventListener("click", () => {
      const arr = Array.isArray(currentConfig.testimonials) ? currentConfig.testimonials : [];
      arr.push({ name: "Novo cliente", text: "Novo depoimento", rating: 5 });
      currentConfig.testimonials = arr;
      renderTextsEditor();
    });
  }

  function renderTextsEditor() {
    $("headline").value = currentConfig.headline || "";
    $("subheadline").value = currentConfig.subheadline || "";
    $("aboutText").value = currentConfig.aboutText || "";
    $("urgencyBadge").value = currentConfig.urgencyBadge || "";
    $("promoText").value = currentConfig.promoText || "";
    $("showPromo").checked = !!currentConfig.showPromo;

    const cont = $("testimonialsContainer");
    cont.innerHTML = "";
    const t = Array.isArray(currentConfig.testimonials) ? currentConfig.testimonials : [];

    t.forEach((x, idx) => {
      const card = document.createElement("div");
      card.className = "smallCard";
      card.innerHTML = `
        <div class="row" style="justify-content:space-between; flex-wrap:wrap;">
          <b style="margin:0;">Depoimento ${idx + 1}</b>
          <button type="button" class="btn danger" data-rm>Remover</button>
        </div>

        <label>Nome</label>
        <input type="text" data-name value="${escapeHtml(x.name || "")}"/>

        <label>Texto</label>
        <textarea data-text rows="3">${escapeHtml(x.text || "")}</textarea>
      `;

      card.querySelector("[data-rm]")?.addEventListener("click", () => {
        if (!confirm("Remover este depoimento?")) return;
        const arr = Array.isArray(currentConfig.testimonials) ? currentConfig.testimonials : [];
        arr.splice(idx, 1);
        currentConfig.testimonials = arr;
        renderTextsEditor();
      });

      cont.appendChild(card);
    });

    ensureTestimonialsAddButton();
  }

  async function saveTexts() {
    currentConfig.headline = $("headline").value || "";
    currentConfig.subheadline = $("subheadline").value || "";
    currentConfig.aboutText = $("aboutText").value || "";
    currentConfig.urgencyBadge = $("urgencyBadge").value || "";
    currentConfig.promoText = $("promoText").value || "";
    currentConfig.showPromo = !!$("showPromo").checked;

    const cont = $("testimonialsContainer");
    const cards = [...cont.querySelectorAll(".smallCard")];
    currentConfig.testimonials = cards.map((card) => ({
      name: card.querySelector("[data-name]")?.value || "",
      text: card.querySelector("[data-text]")?.value || "",
      rating: 5
    }));

    await window.SwingTropicalConfig.save(currentConfig);
  }

  // ---------- JSON tools ----------
  function exportConfig() {
    const blob = new Blob([JSON.stringify(currentConfig, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "swingtropical-config.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importConfig() {
    const file = $("importFile")?.files?.[0];
    if (!file) return alert("Selecione um JSON.");
    const r = new FileReader();
    r.onload = async () => {
      try {
        currentConfig = JSON.parse(String(r.result || "{}"));
        await window.SwingTropicalConfig.save(currentConfig);
        await loadAllConfigs();
        alert("✅ Importado!");
      } catch {
        alert("❌ JSON inválido.");
      }
    };
    r.readAsText(file);
  }

  async function resetToDefaults() {
    if (!confirm("Resetar para padrão?")) return;
    currentConfig = window.SwingTropicalConfig.getDefaults();
    await window.SwingTropicalConfig.save(currentConfig);
    await loadAllConfigs();
    alert("✅ Resetado!");
  }

  // -------------------- Leads (mantém) --------------------
  async function loadLeads() {
    const list = $("leadsList");
    if (!list) return;

    list.innerHTML = "Carregando...";

    let q = supa()
      .from("leads")
      .select("id, created_at, source, name, phone, email, event_date, package, message, status, notes, utm_source, utm_medium, utm_campaign, gclid")
      .order("created_at", { ascending: false })
      .limit(200);

    const st = $("leadStatusFilter")?.value || "";
    if (st) q = q.eq("status", st);

    const { data, error } = await q;
    if (error) { list.innerHTML = "❌ Erro: " + escapeHtml(error.message); return; }
    if (!data?.length) { list.innerHTML = "Nenhum lead encontrado."; return; }

    list.innerHTML = "";
    data.forEach((lead) => {
      const box = document.createElement("div");
      box.className = "smallCard";
      box.innerHTML = `
        <b>${escapeHtml(lead.name || "(sem nome)")}</b>
        <div style="opacity:.85; font-size:12px;">
          ${new Date(lead.created_at).toLocaleString("pt-BR")} • ${escapeHtml(lead.source || "")}
        </div>

        <div style="margin-top:8px;">
          <div><b>Telefone:</b> ${escapeHtml(lead.phone || "")}</div>
          <div><b>Email:</b> ${escapeHtml(lead.email || "")}</div>
          <div><b>Pacote:</b> ${escapeHtml(lead.package || "")}</div>
          <div><b>Data:</b> ${escapeHtml(lead.event_date || "")}</div>
          <div style="margin-top:8px;"><b>Mensagem:</b><br>${escapeHtml(lead.message || "")}</div>
        </div>

        <div class="smallRow">
          <select data-st>
            ${["Novo","Em contato","Fechado","Perdido"].map(s => `<option value="${s}" ${lead.status===s?"selected":""}>${s}</option>`).join("")}
          </select>
          <input data-notes placeholder="Notas" value="${escapeHtml(lead.notes || "")}" />
          <button class="btn primary" data-save>Salvar</button>
          <button class="btn danger" data-del>Excluir</button>
        </div>
      `;

      box.querySelector("[data-save]")?.addEventListener("click", async () => {
        const status = box.querySelector("[data-st]").value;
        const notes = box.querySelector("[data-notes]").value;
        const { error: upErr } = await supa().from("leads").update({ status, notes }).eq("id", lead.id);
        if (upErr) return alert("❌ Erro: " + upErr.message);
        alert("✅ Lead atualizado!");
        loadLeads();
      });

      box.querySelector("[data-del]")?.addEventListener("click", async () => {
        if (!confirm("Excluir este lead?")) return;
        const { error: delErr } = await supa().from("leads").delete().eq("id", lead.id);
        if (delErr) return alert("❌ Erro: " + delErr.message);
        alert("✅ Lead excluído!");
        loadLeads();
      });

      list.appendChild(box);
    });
  }

  // -------------------- Favicon generator (no Config) --------------------
  function renderFaviconBox() {
    // cria UI dentro do card de Config se ainda não existe
    if ($("faviconBox")) return;

    const tab = $("tab-config");
    if (!tab) return;

    const card = tab.querySelector(".card");
    if (!card) return;

    const hr = document.createElement("hr");
    hr.className = "sep";

    const box = document.createElement("div");
    box.id = "faviconBox";
    box.className = "smallCard";
    box.innerHTML = `
      <b>Favicon (gerar e copiar tags)</b>
      <label>Escolha uma imagem (qualquer tamanho)</label>
      <input type="file" id="faviconFile" accept="image/*" />
      <div class="row" style="flex-wrap:wrap;">
        <button class="btn" id="genFaviconBtn" type="button">Gerar favicon</button>
        <button class="btn" id="copyFaviconBtn" type="button">Copiar tags</button>
      </div>
      <label>Tags prontas (cole no &lt;head&gt; do index.html e admin.html)</label>
      <textarea id="faviconTags" rows="6" readonly></textarea>
      <div class="hint">Gera PNG 32x32 e Apple Touch 180x180 com círculo branco e borda amarela.</div>
    `;

    card.appendChild(hr);
    card.appendChild(box);

    $("genFaviconBtn").addEventListener("click", async () => {
      const btn = $("genFaviconBtn");
      const done = setBtnLoading(btn, true, "Gerando...");
      try {
        const file = $("faviconFile")?.files?.[0];
        if (!file) throw new Error("Selecione uma imagem.");

        const b32 = await processImage(file, PRESETS.fav32);
        const b180 = await processImage(file, PRESETS.fav180);

        const d32 = await blobToDataUrl(b32);
        const d180 = await blobToDataUrl(b180);

        $("faviconTags").value =
`<link rel="icon" type="image/png" sizes="32x32" href="${d32}">
<link rel="apple-touch-icon" sizes="180x180" href="${d180}">`;
      } catch (e) {
        alert("❌ " + (e?.message || e));
      } finally { done(); }
    });

    $("copyFaviconBtn").addEventListener("click", async () => {
      const txt = $("faviconTags")?.value || "";
      if (!txt.trim()) return alert("Gere o favicon primeiro.");
      try {
        await navigator.clipboard.writeText(txt);
        alert("✅ Copiado!");
      } catch {
        $("faviconTags").focus();
        $("faviconTags").select();
        document.execCommand("copy");
        alert("✅ Copiado!");
      }
    });
  }

  async function blobToDataUrl(blob) {
    return await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
  }

  // -------------------- save wrappers (feedback) --------------------
  async function runSave(btnId, fn) {
    const btn = $(btnId);
    const done = setBtnLoading(btn, true, "Salvando...");
    try {
      await fn();
      alert("✅ Salvo!");
    } catch (e) {
      alert("❌ Erro ao salvar: " + (e?.message || e));
    } finally {
      done();
    }
  }

  // -------------------- init --------------------
  document.addEventListener("DOMContentLoaded", async () => {
    wireLoginTabs();
    setupAdminTabs();

    // login
    $("loginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      setLoginMsg("Entrando...");
      try {
        await doLoginPassword(($("userInput")?.value || "").trim(), $("passwordInput")?.value || "");
        await refreshAuthUI();
      } catch (err) {
        console.warn(err);
        setLoginMsg("❌ " + (err?.message || String(err)));
      }
    });

    $("magicBtn")?.addEventListener("click", async () => {
      setLoginMsg("Enviando link...");
      try {
        await doLoginMagic(($("magicEmailInput")?.value || "").trim());
        setLoginMsg("✅ Link enviado! Confira seu email.");
      } catch (err) {
        console.warn(err);
        setLoginMsg("❌ " + (err?.message || String(err)));
      }
    });

    // common buttons
    $("requestAccessBtn")?.addEventListener("click", requestAccess);
    $("logoutBtn")?.addEventListener("click", logout);
    $("logoutBtn2")?.addEventListener("click", logout);
    $("previewBtn")?.addEventListener("click", previewSite);

    // upload buttons
    $("uploadHeroBtn")?.addEventListener("click", uploadHero);
    $("uploadLogoBtn")?.addEventListener("click", uploadLogo);

    // save buttons
    $("saveImagesBtn")?.addEventListener("click", () => runSave("saveImagesBtn", saveImages));
    $("savePackagesBtn")?.addEventListener("click", () => runSave("savePackagesBtn", savePackages));
    $("saveContactBtn")?.addEventListener("click", () => runSave("saveContactBtn", saveContact));
    $("saveTextsBtn")?.addEventListener("click", () => runSave("saveTextsBtn", saveTexts));

    // leads
    $("reloadLeadsBtn")?.addEventListener("click", loadLeads);
    $("leadStatusFilter")?.addEventListener("change", loadLeads);

    // config tools
    $("exportBtn")?.addEventListener("click", exportConfig);
    $("importBtn")?.addEventListener("click", importConfig);
    $("resetBtn")?.addEventListener("click", resetToDefaults);
    $("testWhatsBtn")?.addEventListener("click", testWhatsApp);

    // start
    await refreshAuthUI();
  });
})();
