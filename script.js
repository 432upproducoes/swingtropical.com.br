(function () {
  if (window.__SwingTropicalInitialized) return;
  window.__SwingTropicalInitialized = true;

  /* =================================================================================================
  ======================================= CONFIG / CONSTANTES =======================================
  ================================================================================================= */

  const GOOGLE_ADS_SEND_TO_CONTACT = "AW-17876291573/Iv_nCOXRzfgbEPWfisxC";

  // Estado interno (para navegação do lightbox)
  let __galleryUrls = [];
  let __lightboxIndex = 0;

  document.addEventListener("DOMContentLoaded", async () => {
    try {
      /* ===============================================================================================
      ======================================= LOAD CONFIG (SUPABASE) ==================================
      =============================================================================================== */

      let cfg = null;
      try {
        cfg = await window.SwingTropicalConfig.load();
      } catch (e) {
        console.warn("Config load failed, using defaults:", e);
        cfg = window.SwingTropicalConfig.getDefaults ? window.SwingTropicalConfig.getDefaults() : {};
      }

      /* ===============================================================================================
      ============================================== INIT SITE ========================================
      =============================================================================================== */

      initSite(cfg);
      bindHandlers(cfg);
      setupAnimationsOnce();
      enableLightboxNav(); // setas + swipe (uma vez só)
    } catch (e) {
      console.warn("Init error:", e);
      showVisibleError("Erro ao iniciar o site. Atualize a página.");
    }
  });

  /* =================================================================================================
  ======================================= CONVERSÃO + LEADS =========================================
  ================================================================================================= */

  function trackGoogleAdsConversion(sendTo, value = 1.0, currency = "BRL") {
    try {
      if (typeof gtag !== "function") return;
      gtag("event", "conversion", { send_to: sendTo, value, currency });
    } catch (_) {}
  }

  function getAttribution() {
    const url = new URL(window.location.href);
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"];
    const fromUrl = {};
    keys.forEach((k) => {
      const v = url.searchParams.get(k);
      if (v) fromUrl[k] = v;
    });

    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem("st_attrib") || "{}");
    } catch {}

    const merged = { ...saved, ...fromUrl };
    try {
      localStorage.setItem("st_attrib", JSON.stringify(merged));
    } catch {}

    return merged;
  }

  async function captureLead(lead) {
    try {
      const client = window.SwingTropicalConfig?.supabase;
      if (!client) return;

      const attrib = getAttribution();
      const payload = {
        source: lead.source || "unknown",
        name: lead.name || null,
        phone: lead.phone || null,
        email: lead.email || null,
        event_date: lead.event_date || null,
        package: lead.package || null,
        message: lead.message || null,

        page_url: window.location.href,
        referrer: document.referrer || null,

        utm_source: attrib.utm_source || null,
        utm_medium: attrib.utm_medium || null,
        utm_campaign: attrib.utm_campaign || null,
        utm_content: attrib.utm_content || null,
        utm_term: attrib.utm_term || null,
        gclid: attrib.gclid || null,
        fbclid: attrib.fbclid || null,

        status: "Novo",
      };

      // honeypot (anti-spam)
      if (lead.website && String(lead.website).trim()) return;

      await client.from("leads").insert(payload);
    } catch (e) {
      console.warn("captureLead failed:", e?.message || e);
    }
  }

  /* =================================================================================================
  =========================================== RENDER DO SITE ========================================
  ================================================================================================= */

  function initSite(cfg) {
    // Hero background
    const hero = document.querySelector(".hero");
    if (hero && cfg.heroImage) hero.style.backgroundImage = `url('${cfg.heroImage}')`;

    // Textos
    setText("headline", cfg.headline || "");
    setText("subheadline", cfg.subheadline || "");
    setText("aboutText", cfg.aboutText || "");

    // Promo bar + urgência
    const promoBar = document.getElementById("promoBar");
    if (promoBar) {
      promoBar.style.display = cfg.showPromo ? "block" : "none";
      setText("promoText", cfg.promoText || "");
    }
    setText("urgencyBadge", cfg.urgencyBadge || "");

    // Footer
    const phoneFmt = window.SwingTropicalConfig?.formatWhatsApp
      ? window.SwingTropicalConfig.formatWhatsApp(cfg.whatsapp || "")
      : cfg.whatsapp || "";

    setText("footerPhone", phoneFmt);
    setText("footerEmail", cfg.email || "");
    setText("footerInstagram", cfg.instagram || "");

    // WhatsApp float href
    const waFloat = document.getElementById("whatsappFloat");
    if (waFloat) {
      const wa = String(cfg.whatsapp || "").replace(/\D/g, "");
      waFloat.href = `https://wa.me/${wa}?text=${encodeURIComponent(
        "Olá! Gostaria de um orçamento para o meu evento."
      )}`;
    }

    // Renderizações
    renderPackages(cfg.packages || []);
    renderGallery(cfg.galleryImages || []);
    renderTestimonials(cfg.testimonials || []);
    setupContactForm(cfg);
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value ?? "";
  }

  /* =================================================================================================
  ============================================== PACOTES ============================================
  ================================================================================================= */

  function renderPackages(pkgs) {
    const cont = document.getElementById("packagesGrid");
    if (!cont) return;
    cont.innerHTML = "";

    (pkgs || [])
      .filter((p) => p && p.active !== false)
      .forEach((p) => {
        const card = document.createElement("div");
        card.className = "package-card";

        const badge = p.badge ? `<div class="package-badge">${escapeHtml(p.badge)}</div>` : "";
        const items = (Array.isArray(p.items) ? p.items : []).map((i) => `<li>${escapeHtml(i)}</li>`).join("");

        card.innerHTML = `
          ${badge}
          <h3>${escapeHtml(p.name || "")}</h3>
          <p class="package-description">${escapeHtml(p.description || "")}</p>
          <div class="package-price">R$ ${formatPrice(p.price || 0)} <small>/evento</small></div>
          <ul class="package-items">${items}</ul>
          <a href="#contact" class="cta-button choose-package" data-package="${escapeAttr(p.name || "")}">Escolher Pacote</a>
        `;

        cont.appendChild(card);
      });
  }

  /* =================================================================================================
  ============================================== GALERIA ============================================
  ================================================================================================= */

  function renderGallery(imgs) {
    const cont = document.getElementById("galleryGrid");
    if (!cont) return;

    const urls = (imgs || []).filter(Boolean);
    __galleryUrls = urls; // salva a lista para navegação do lightbox

    cont.innerHTML = "";

    urls.forEach((url, i) => {
      const div = document.createElement("div");
      div.className = "gallery-item";

      // IMPORTANTE: aqui já fica lazy + async (sem precisar de watchers no final do arquivo)
      div.innerHTML = `<img src="${escapeAttr(url)}" alt="Evento SwingTropical ${i + 1}" loading="lazy" decoding="async">`;

      div.addEventListener("click", () => openLightbox(url, i));
      cont.appendChild(div);
    });
  }

  /* =================================================================================================
  ============================================ DEPOIMENTOS ==========================================
  ================================================================================================= */

  function renderTestimonials(tests) {
    const cont = document.getElementById("testimonialsGrid");
    if (!cont) return;
    cont.innerHTML = "";

    (tests || []).forEach((t) => {
      const card = document.createElement("div");
      card.className = "testimonial-card";

      const rating = Math.max(0, Math.min(5, Number(t.rating || 5)));
      const stars = "⭐".repeat(rating);

      card.innerHTML = `
        <div class="testimonial-rating">${stars}</div>
        <p class="testimonial-text">"${escapeHtml(t.text || "")}"</p>
        <p class="testimonial-author">— ${escapeHtml(t.name || "")}</p>
      `;
      cont.appendChild(card);
    });
  }

  /* =================================================================================================
  ============================================= FORM / CONTATO ======================================
  ================================================================================================= */

  function setupContactForm(cfg) {
    const f = document.getElementById("contactForm");
    if (!f) return;

    // preencher select de pacotes
    const sel = f.querySelector('select[name="package"]');
    if (sel) {
      sel.innerHTML = `<option value="">Selecione o Pacote</option>`;
      (cfg.packages || [])
        .filter((p) => p && p.active !== false)
        .forEach((p) => {
          const o = document.createElement("option");
          o.value = p.name || "";
          o.textContent = `${p.name || ""} - R$ ${formatPrice(p.price || 0)}`;
          sel.appendChild(o);
        });
    }

    f.addEventListener("submit", (e) => {
      e.preventDefault();

      // conversão + lead
      trackGoogleAdsConversion(GOOGLE_ADS_SEND_TO_CONTACT);

      const fd = new FormData(f);
      captureLead({
        source: "form_submit",
        name: fd.get("name"),
        phone: fd.get("phone"),
        email: fd.get("email"),
        event_date: fd.get("date"),
        package: fd.get("package"),
        message: fd.get("message"),
        website: fd.get("website"),
      });

      sendToWhatsApp(cfg.whatsapp || "", fd);
    });
  }

  /* =================================================================================================
  =============================================== HANDLERS ==========================================
  ================================================================================================= */

  function bindHandlers(cfg) {
    // escolher pacote
    document.addEventListener("click", (e) => {
      const a = e.target.closest(".choose-package");
      if (!a) return;
      const pkg = a.getAttribute("data-package") || "";
      selectPackage(pkg);
    });

    // smooth scroll
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const href = a.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // lightbox fechar
    document.querySelector(".lightbox-close")?.addEventListener("click", closeLightbox);
    document.getElementById("lightbox")?.addEventListener("click", (e) => {
      if (e.target && e.target.id === "lightbox") closeLightbox();
    });

    // WhatsApp float tracking + lead
    const waFloat = document.getElementById("whatsappFloat");
    if (waFloat) {
      waFloat.addEventListener(
        "click",
        () => {
          trackGoogleAdsConversion(GOOGLE_ADS_SEND_TO_CONTACT);
          captureLead({ source: "whatsapp_click" });
        },
        { passive: true }
      );
    }
  }

  /* =================================================================================================
  =============================================== WHATSAPP ==========================================
  ================================================================================================= */

  function sendToWhatsApp(num, fd) {
    const wa = String(num || "").replace(/\D/g, "");

    const data = {
      name: fd.get("name") || "",
      phone: fd.get("phone") || "",
      email: fd.get("email") || "",
      date: fd.get("date") || "",
      package: fd.get("package") || "",
      message: fd.get("message") || "",
    };

    let txt = `*Olá! Gostaria de um orçamento para:*\n\n`;
    txt += `👤 *Nome:* ${data.name}\n`;
    txt += `📱 *Telefone:* ${data.phone}\n`;
    if (data.email) txt += `📧 *Email:* ${data.email}\n`;
    if (data.date) txt += `📅 *Data do Evento:* ${formatDate(data.date)}\n`;
    if (data.package) txt += `📦 *Pacote:* ${data.package}\n`;
    if (data.message) txt += `\n💬 *Mensagem:*\n${data.message}`;

    const url = `https://wa.me/${wa}?text=${encodeURIComponent(txt)}`;
    window.open(url, "_blank");
  }

  function formatDate(ds) {
    if (!ds) return "";
    const d = new Date(ds + "T00:00:00");
    return d.toLocaleDateString("pt-BR");
  }

  /* =================================================================================================
  =============================================== LIGHTBOX ==========================================
  ================================================================================================= */

  function openLightbox(url, index = 0) {
    const lb = document.getElementById("lightbox");
    const img = document.getElementById("lightboxImg");
    if (!lb || !img) return;

    __lightboxIndex = Number.isFinite(index) ? index : 0;
    img.src = url;

    lb.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    const lb = document.getElementById("lightbox");
    if (!lb) return;

    lb.classList.remove("active");
    document.body.style.overflow = "auto";
  }

  // Setas + swipe (uma vez)
  function enableLightboxNav() {
    const grid = document.getElementById("galleryGrid");
    const lb = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightboxImg");
    if (!grid || !lb || !lbImg) return;

    // cria botões se não existirem
    if (!lb.querySelector(".lightbox-prev")) {
      const prev = document.createElement("button");
      prev.className = "lightbox-nav lightbox-prev";
      prev.type = "button";
      prev.setAttribute("aria-label", "Anterior");
      prev.textContent = "‹";

      const next = document.createElement("button");
      next.className = "lightbox-nav lightbox-next";
      next.type = "button";
      next.setAttribute("aria-label", "Próxima");
      next.textContent = "›";

      lb.appendChild(prev);
      lb.appendChild(next);
    }

    const show = (i) => {
      const imgs = Array.isArray(__galleryUrls) ? __galleryUrls : [];
      if (!imgs.length) return;
      __lightboxIndex = (i + imgs.length) % imgs.length;
      lbImg.src = imgs[__lightboxIndex];
    };

    lb.querySelector(".lightbox-prev")?.addEventListener("click", (e) => {
      e.stopPropagation();
      show(__lightboxIndex - 1);
    });

    lb.querySelector(".lightbox-next")?.addEventListener("click", (e) => {
      e.stopPropagation();
      show(__lightboxIndex + 1);
    });

    // teclado
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("active")) return;
      if (e.key === "ArrowLeft") show(__lightboxIndex - 1);
      if (e.key === "ArrowRight") show(__lightboxIndex + 1);
      if (e.key === "Escape") closeLightbox();
    });

    // swipe
    let x0 = 0;
    let dx = 0;

    lb.addEventListener(
      "touchstart",
      (e) => {
        x0 = e.touches?.[0]?.clientX || 0;
        dx = 0;
      },
      { passive: true }
    );

    lb.addEventListener(
      "touchmove",
      (e) => {
        dx = (e.touches?.[0]?.clientX || 0) - x0;
      },
      { passive: true }
    );

    lb.addEventListener("touchend", () => {
      if (Math.abs(dx) > 45) show(__lightboxIndex + (dx < 0 ? 1 : -1));
    });
  }

  /* =================================================================================================
  ================================================ UTILS ============================================
  ================================================================================================= */

  function selectPackage(name) {
    const sel = document.querySelector('#contactForm select[name="package"]');
    if (sel) sel.value = name;
  }

  function formatPrice(p) {
    return Number(p || 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 });
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function escapeAttr(s) {
    return escapeHtml(s);
  }

  function showVisibleError(msg) {
    const div = document.createElement("div");
    div.style.cssText =
      "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;background:#111b;backdrop-filter:blur(6px);border:1px solid #fff3;padding:12px 14px;border-radius:12px;color:#fff;font-family:system-ui;";
    div.textContent = msg;
    document.body.appendChild(div);
  }

  /* =================================================================================================
  ============================================== ANIMAÇÕES ==========================================
  ================================================================================================= */

  function setupAnimationsOnce() {
    if (window.__SwingTropicalAnimations) return;
    window.__SwingTropicalAnimations = true;

    if (!("IntersectionObserver" in window)) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.style.opacity = "1";
            en.target.style.transform = "translateY(0)";
          }
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll("section").forEach((s, i) => {
      s.style.opacity = "0";
      s.style.transform = "translateY(24px)";
      s.style.transition = "opacity .6s ease, transform .6s ease";
      s.style.transitionDelay = `${Math.min(i * 0.06, 0.35)}s`;
      obs.observe(s);
    });
  }
})();
