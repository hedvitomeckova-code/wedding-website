(() => {
  const cfg = window.SUPABASE_CONFIG || {};
  const form = document.getElementById("photo-upload-form");
  const fileInput = document.getElementById("photo-file");
  const statusEl = document.getElementById("photo-upload-status");
  const galleryEl = document.getElementById("photo-gallery");
  const galleryEmpty = document.getElementById("photo-gallery-empty");
  const galleryNote = document.getElementById("photo-gallery-note");
  const configBanner = document.getElementById("photo-config-banner");

  function t(key) {
    const lang = localStorage.getItem("wedding-lang") || "cs";
    const dict = (window.I18N && (window.I18N[lang] || window.I18N.cs)) || {};
    return dict[key] != null ? dict[key] : key;
  }

  function setStatus(key, isError) {
    if (!statusEl) return;
    statusEl.dataset.i18n = key;
    statusEl.textContent = t(key);
    statusEl.classList.toggle("is-error", Boolean(isError));
    statusEl.hidden = false;
  }

  function isConfigured() {
    const url = (cfg.url || "").trim();
    const key = (cfg.anonKey || "").trim();
    if (!url || !key) return false;
    if (/YOUR_|xxxx|example/i.test(url) || /YOUR_|xxxx|example/i.test(key)) return false;
    return true;
  }

  function showUnconfigured() {
    if (configBanner) {
      configBanner.hidden = false;
      configBanner.textContent = t("photos.configMissing");
      configBanner.dataset.i18n = "photos.configMissing";
    }
    if (form) {
      form.querySelectorAll("input, button").forEach((el) => {
        el.disabled = true;
      });
    }
    if (galleryEmpty) {
      galleryEmpty.hidden = false;
      galleryEmpty.textContent = t("photos.configMissing");
      galleryEmpty.dataset.i18n = "photos.configMissing";
    }
    if (galleryNote) galleryNote.hidden = true;
  }

  function publicUrl(path) {
    const base = cfg.url.replace(/\/$/, "");
    const encoded = String(path)
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    return `${base}/storage/v1/object/public/${cfg.bucket}/${encoded}`;
  }

  function initStoryVideo() {
    const video = document.getElementById("story-video");
    const fileName = (cfg.storyVideo || "").trim();
    if (!video || !isConfigured() || !fileName) return;
    video.src = publicUrl(fileName);
  }

  function renderGallery(files) {
    if (!galleryEl) return;

    galleryEl.innerHTML = "";
    const images = (files || []).filter((f) => !f.name.endsWith("/") && /\.(jpe?g|png|gif|webp|heic)$/i.test(f.name));

    if (!images.length) {
      if (galleryEmpty) {
        galleryEmpty.hidden = false;
        galleryEmpty.textContent = t("photos.galleryEmpty");
        galleryEmpty.dataset.i18n = "photos.galleryEmpty";
      }
      return;
    }

    if (galleryEmpty) galleryEmpty.hidden = true;

    const frag = document.createDocumentFragment();
    images
      .sort((a, b) => String(b.created_at || b.name).localeCompare(String(a.created_at || a.name)))
      .forEach((file) => {
        const figure = document.createElement("figure");
        figure.className = "photo-gallery__item";

        const img = document.createElement("img");
        img.src = publicUrl(file.name);
        img.alt = t("photos.galleryItemAlt");
        img.loading = "lazy";
        img.decoding = "async";

        figure.appendChild(img);
        frag.appendChild(figure);
      });

    galleryEl.appendChild(frag);
  }

  async function loadGallery(client) {
    if (!galleryEl) return;
    try {
      const { data, error } = await client.storage.from(cfg.bucket).list("", {
        limit: 200,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (error) throw error;
      renderGallery(data || []);
    } catch (err) {
      console.warn("[photos] gallery load failed", err);
      if (galleryEmpty) {
        galleryEmpty.hidden = false;
        galleryEmpty.textContent = t("photos.galleryError");
        galleryEmpty.dataset.i18n = "photos.galleryError";
      }
    }
  }

  function safeFileName(name) {
    return String(name || "photo.jpg")
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80);
  }

  async function handleUpload(client, event) {
    event.preventDefault();
    if (!fileInput || !fileInput.files || !fileInput.files.length) {
      setStatus("photos.uploadNeedFile", true);
      return;
    }

    const files = [...fileInput.files];
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    setStatus("photos.uploadProgress", false);

    let ok = 0;
    let fail = 0;

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        fail += 1;
        continue;
      }
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeFileName(file.name)}`;
      const { error } = await client.storage.from(cfg.bucket).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "image/jpeg",
      });
      if (error) {
        console.warn("[photos] upload failed", error);
        fail += 1;
      } else {
        ok += 1;
      }
    }

    if (submitBtn) submitBtn.disabled = false;
    fileInput.value = "";

    if (ok && !fail) setStatus("photos.uploadSuccess", false);
    else if (ok && fail) setStatus("photos.uploadPartial", true);
    else setStatus("photos.uploadError", true);

    if (ok) await loadGallery(client);
  }

  function init() {
    initStoryVideo();

    if (!isConfigured()) {
      showUnconfigured();
      return;
    }

    if (configBanner) configBanner.hidden = true;

    if (typeof window.supabase === "undefined" || !window.supabase.createClient) {
      showUnconfigured();
      if (configBanner) {
        configBanner.hidden = false;
        configBanner.textContent = t("photos.sdkMissing");
        configBanner.dataset.i18n = "photos.sdkMissing";
      }
      return;
    }

    const client = window.supabase.createClient(cfg.url.trim(), cfg.anonKey.trim());

    if (form) {
      form.addEventListener("submit", (e) => handleUpload(client, e));
    }

    loadGallery(client);

    document.addEventListener("wedding:lang", () => {
      document.querySelectorAll("#fotografie [data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (key) el.textContent = t(key);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
