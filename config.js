// SwingTropical - Sistema de Configuração (Supabase)
// - Leitura pública via Supabase
// - Escrita apenas para admins logados (Supabase Auth + RLS)

(function () {
  const SUPABASE_URL = "https://nkjuzaxlyivbkdjdbjsa.supabase.co";
  const SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ranV6YXhseWl2YmtkamRianNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwMzkyMTAsImV4cCI6MjA4NjYxNTIxMH0.ZCYbuURNUhy_PyUH7DHcMaRASLJMTOUSBQcCG8Jb0gA";
  const SITE_CONFIG_KEY = "main";

  const CACHE_KEY = "swingTropicalConfig_cache";

  let _client = null;

  function getSupabaseClient() {
    if (_client) return _client;

    // UMD build coloca em window.supabase
    const sb = window.supabase;
    if (!sb || typeof sb.createClient !== "function") {
      throw new Error(
        "Supabase não carregou (window.supabase indefinido). Verifique o script UMD no index.html/admin.html."
      );
    }

    _client = sb.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return _client;
  }

  function mergeDefaults(defaults, incoming) {
    const cfg = { ...defaults, ...(incoming || {}) };
    cfg.galleryImages = Array.isArray(cfg.galleryImages) ? cfg.galleryImages : defaults.galleryImages;
    cfg.packages = Array.isArray(cfg.packages) ? cfg.packages : defaults.packages;
    cfg.testimonials = Array.isArray(cfg.testimonials) ? cfg.testimonials : defaults.testimonials;
    return cfg;
  }

  const SwingTropicalConfig = {
    load: async function () {
      const defaults = this.getDefaults();

      // 1) tenta Supabase
      try {
        const client = getSupabaseClient();
        const { data, error } = await client
          .from("site_configs")
          .select("data")
          .eq("key", SITE_CONFIG_KEY)
          .single();

        if (!error && data?.data) {
          const merged = mergeDefaults(defaults, data.data);
          localStorage.setItem(CACHE_KEY, JSON.stringify(merged));
          return merged;
        }
      } catch (e) {
        // Não quebra o site: só loga e continua fallback
        console.warn("Falha ao carregar do Supabase, usando fallback.", e?.message || e);
      }

      // 2) cache local
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        try {
          return mergeDefaults(defaults, JSON.parse(cached));
        } catch (e) {
          // ignora cache inválido
        }
      }

      // 3) defaults
      return defaults;
    },

    save: async function (config) {
      const normalized = mergeDefaults(this.getDefaults(), config);

      const client = getSupabaseClient(); // aqui se não tiver supabase, deve falhar mesmo
      const { error } = await client
        .from("site_configs")
        .upsert({ key: SITE_CONFIG_KEY, data: normalized });

      if (error) throw error;

      localStorage.setItem(CACHE_KEY, JSON.stringify(normalized));
    },

    getDefaults: function () {
      return {
        // CONTATO
        whatsapp: "5511948564577",
        email: "swingtropicalbanda@gmail.com",
        instagram: "@swingtropical.oficial",

        // TEXTOS PRINCIPAIS
        headline: "A ENERGIA QUE MARCA SUA HISTÓRIA",
        subheadline:
          "Banda profissional para formaturas, casamentos e eventos corporativos em São Paulo",
        aboutText:
          "Somos a SwingTropical, banda especializada em eventos de alto padrão. Com anos de experiência e clientes renomados como jogadores de futebol e artistas da Globo, levamos energia e profissionalismo para sua comemoração.",

        // PROMOÇÕES E BADGES
        urgencyBadge: "🔥 Últimas vagas Junho/Julho 2026",
        promoText: "⚡ Desconto 10% para fechamento em 48h",
        showPromo: true,

        // IMAGENS
        heroImage:
          "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1920",
        logoUrl: "",
        galleryImages: [
          "https://images.unsplash.com/photo-1501612780327-45045538702b?w=800",
          "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800",
          "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800",
          "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800",
          "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800",
          "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800",
          "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=800",
        ],

        // PACOTES
        packages: [
          {
            id: 1,
            active: true,
            name: "Solo Premium",
            price: "750",
            badge: "",
            description: "Cantor solo com violão",
            items: [
              "Cantor solo profissional",
              "Violão/teclado",
              "Som básico + 2 microfones",
              "Iluminação simples",
              "3 horas de apresentação",
              "Repertório variado",
            ],
          },
          {
            id: 2,
            active: true,
            name: "Dupla Acústica",
            price: "1500",
            badge: "",
            description: "Voz e violão ao pôr do sol",
            items: [
              "Dupla profissional",
              "Voz + instrumento",
              "Som profissional",
              "Iluminação ambiente",
              "3-4 horas",
              "Repertório personalizado",
            ],
          },
          {
            id: 3,
            active: true,
            name: "Dupla Premium",
            price: "1800",
            badge: "",
            description: "Experiência acústica completa",
            items: [
              "Dupla premium",
              "Som e luz profissional",
              "DJ para intervalos",
              "4 horas de show",
              "Repertório exclusivo",
              "Coordenação técnica",
            ],
          },
          {
            id: 4,
            active: true,
            name: "Experience",
            price: "2990",
            badge: "",
            description: "Solo/dupla com estrutura completa",
            items: [
              "Cantor solo ou dupla premium",
              "Som + luz profissional",
              "DJ incluso",
              "Efeitos especiais",
              "4 horas",
              "Repertório exclusivo",
            ],
          },
          {
            id: 5,
            active: true,
            name: "Banda Essencial",
            price: "4500",
            badge: "",
            description: "Banda completa 6-7 integrantes",
            items: [
              "Banda 6-7 integrantes",
              "Som profissional",
              "Iluminação cênica",
              "DJ para intervalos (2h)",
              "4 horas de show",
              "Repertório eclético",
            ],
          },
          {
            id: 6,
            active: true,
            name: "Completo",
            price: "8900",
            badge: "⭐ MAIS VENDIDO",
            description: "Banda + estrutura profissional",
            items: [
              "Banda 8 integrantes",
              "Estrutura Box Truss",
              "Som + luz profissional",
              "DJ profissional (4h)",
              "5 horas de show",
              "Efeitos especiais",
              "Coordenação técnica",
            ],
          },
          {
            id: 7,
            active: true,
            name: "VIP Total",
            price: "16900",
            badge: "💎 PREMIUM",
            description: "Experiência completa e exclusiva",
            items: [
              "Banda 8-10 integrantes",
              "Estrutura completa",
              "Telão LED 3x2m",
              "Iluminação cinematográfica",
              "Efeitos especiais premium",
              "DJ + MC",
              "6 horas",
              "Coordenador dedicado",
            ],
          },
        ],

        // DEPOIMENTOS
        testimonials: [
          {
            name: "Turma Medicina USP 2025",
            text: "A SwingTropical fez nossa formatura ser inesquecível! A energia da banda contagiou todos os formandos e convidados.",
            rating: 5,
          },
          {
            name: "Maria Silva - Noiva",
            text: "Escolhemos a dupla acústica para nosso casamento e foi perfeito. Profissionalismo e qualidade musical impressionantes!",
            rating: 5,
          },
          {
            name: "José Santos - Diretor RH",
            text: "Contratamos para nosso evento corporativo de fim de ano. Superou todas as expectativas. Equipe extremamente profissional.",
            rating: 5,
          },
        ],
      };
    },

    validateWhatsApp: function (number) {
      const cleaned = (number || "").replace(/\D/g, "");
      return /^55\d{10,11}$/.test(cleaned);
    },

    formatWhatsApp: function (number) {
      const cleaned = (number || "").replace(/\D/g, "");
      if (cleaned.length === 13) {
        return `+${cleaned.slice(0, 2)} (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 9)}-${cleaned.slice(9)}`;
      }
      return number;
    },

    // expõe o client para o admin.js usar (storage/auth)
    get supabase() {
      return getSupabaseClient();
    },
  };

  // Exporta global
  window.SwingTropicalConfig = SwingTropicalConfig;
})();
