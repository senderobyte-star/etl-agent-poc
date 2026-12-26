/*
 * Configuración editable del footer (único punto de configuración).
 * Si githubRepoUrl está vacío, el enlace a GitHub se oculta automáticamente.
 */
const APP_CONFIG = {
  linkedinUrl: "https://www.linkedin.com/in/marcos-sucre-tech",
  websiteUrl: "https://senderobyte.vercel.app",
  githubRepoUrl: "",
};

(function () {
  "use strict";

  const state = {
    engine: "powercenter", // "powercenter" | "ssis" | "abinitio"
    step: "1",             // "1" | "2" | "3"
    csvKey: "clientes",    // "clientes" | "ventas"
    abinitioKey: "abinitio_dml", // "abinitio_dml" | "abinitio_xfr"
  };

  let toastTimer = null;

  /* ---------------- Utilidades ---------------- */

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2200);
  }

  function copyText(text, label) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => showToast(`Copiado: ${label}`),
        () => fallbackCopy(text, label)
      );
      return;
    }
    fallbackCopy(text, label);
  }

  function fallbackCopy(text, label) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand("copy");
      showToast(ok ? `Copiado: ${label}` : "No se pudo copiar automáticamente");
    } catch (_err) {
      showToast("No se pudo copiar automáticamente");
    } finally {
      document.body.removeChild(textarea);
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Descarga iniciada: ${filename}`);
  }

  /* Parser CSV minimalista con soporte para comillas */
  function parseCsv(csvText) {
    const lines = String(csvText || "").replace(/\r\n/g, "\n").split("\n").filter((l) => l.length > 0);
    if (!lines.length) return { headers: [], rows: [] };

    function parseLine(line) {
      const cells = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === "," && !inQuotes) {
          cells.push(current);
          current = "";
        } else {
          current += ch;
        }
      }
      cells.push(current);
      return cells;
    }

    const headers = parseLine(lines[0]);
    const rows = lines.slice(1).map(parseLine);
    return { headers, rows };
  }

  /* ---------------- Resaltado sintáctico liviano (single-pass) ---------------- */

  function highlightXml(raw) {
    const escaped = escapeHtml(raw);
    return escaped.replace(
      /(&lt;!--[\s\S]*?--&gt;)|(&lt;\?[\s\S]*?\?&gt;)|(&lt;\/?)([A-Za-z_][\w:.-]*)([\s\S]*?)(\/?&gt;)/g,
      function (_match, comment, decl, open, tagName, attrs, close) {
        if (comment) return `<span class="tok-comment">${comment}</span>`;
        if (decl) return `<span class="tok-comment">${decl}</span>`;
        const styledAttrs = attrs.replace(
          /([A-Za-z_][\w:.-]*)(\s*=\s*)(&quot;[^&]*?&quot;)/g,
          '<span class="tok-attr">$1</span>$2<span class="tok-str">$3</span>'
        );
        return `<span class="tok-tag">${open}${tagName}</span>${styledAttrs}<span class="tok-tag">${close}</span>`;
      }
    );
  }

  function highlightJson(raw) {
    const escaped = escapeHtml(raw);
    return escaped.replace(
      /(&quot;(?:\\.|[^&]|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)/g,
      function (match, str, colon, boolNull, num) {
        if (str) {
          if (colon) return `<span class="tok-key">${str}</span>${colon}`;
          return `<span class="tok-str">${str}</span>`;
        }
        if (boolNull) return `<span class="tok-kw">${boolNull}</span>`;
        if (num) return `<span class="tok-num">${num}</span>`;
        return match;
      }
    );
  }

  function highlightAbInitio(raw) {
    const escaped = escapeHtml(raw);
    return escaped.replace(
      /(\/\*[\s\S]*?\*\/)|(&quot;[^&]*?&quot;)|(::)|\b(record|end|begin|let|if|else|string|decimal|date|NULL|out|in|reformat|first_defined|string_upcase|string_lrtrim|string_downcase|re_replace)\b/g,
      function (match, comment, str, op, kw) {
        if (comment) return `<span class="tok-comment">${comment}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (op) return `<span class="tok-op">${op}</span>`;
        if (kw) return `<span class="tok-kw">${kw}</span>`;
        return match;
      }
    );
  }

  /* ---------------- Renderizado ---------------- */

  function renderFooterLinks() {
    const container = document.getElementById("footer-links");
    if (!container) return;

    const links = [];
    if (APP_CONFIG.websiteUrl && APP_CONFIG.websiteUrl.trim()) {
      links.push({ label: "Sendero Byte", url: APP_CONFIG.websiteUrl.trim() });
    }
    if (APP_CONFIG.linkedinUrl && APP_CONFIG.linkedinUrl.trim()) {
      links.push({ label: "LinkedIn", url: APP_CONFIG.linkedinUrl.trim() });
    }
    if (APP_CONFIG.githubRepoUrl && APP_CONFIG.githubRepoUrl.trim()) {
      links.push({ label: "GitHub", url: APP_CONFIG.githubRepoUrl.trim() });
    }

    container.innerHTML = links
      .map(
        (item) =>
          `<a class="footer-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)} &nearr;</a>`
      )
      .join("");
  }

  function renderGlobalStatus(report) {
    const card = document.getElementById("global-status-card");
    if (!card || !report || !report.summary) return;

    const { passed, warnings, failed, total } = report.summary;
    const status = report.overall_status;

    card.classList.remove("is-pass", "is-warn", "is-fail");
    let label = "DESCONOCIDO";
    if (status === "PASS") {
      card.classList.add("is-pass");
      label = "VALIDACIÓN OK";
    } else if (status === "PASS_WITH_WARNINGS") {
      card.classList.add("is-warn");
      label = "OK CON ADVERTENCIAS";
    } else if (status === "FAIL") {
      card.classList.add("is-fail");
      label = "VALIDACIÓN FALLIDA";
    }

    card.innerHTML = `
      <div class="status-summary-title">Estado global (Python stdlib)</div>
      <div class="status-summary-value">${escapeHtml(label)}</div>
      <div class="status-summary-counts">
        <span>OK: ${passed}/${total}</span>
        <span>WARN: ${warnings}</span>
        <span>FAIL: ${failed}</span>
      </div>
      <div class="status-summary-meta">Generado: ${escapeHtml(report.generated_at)}</div>
    `;
  }

  function renderSpecStep(bundle) {
    const contract = bundle.contract || {};
    const pipeline = contract.pipeline || {};
    const mapa =
      (contract.reglas_transformacion &&
        contract.reglas_transformacion.clasificacion_tipo_cliente &&
        contract.reglas_transformacion.clasificacion_tipo_cliente.mapa) ||
      {};
    const defaultTipo =
      (contract.reglas_transformacion &&
        contract.reglas_transformacion.clasificacion_tipo_cliente &&
        contract.reglas_transformacion.clasificacion_tipo_cliente.default) ||
      "NO_CLASIFICADO";

    const specSummary = document.getElementById("spec-summary");
    if (specSummary) {
      const grouped = Object.entries(mapa).reduce((acc, [src, dst]) => {
        if (!acc[dst]) acc[dst] = [];
        acc[dst].push(src);
        return acc;
      }, {});
      const reglasHtml = Object.entries(grouped)
        .map(([dst, srcs]) => `<li><code>${escapeHtml(srcs.join(", "))}</code> &rarr; <strong>${escapeHtml(dst)}</strong></li>`)
        .join("");

      specSummary.innerHTML = `
        <div class="spec-kv">
          <div class="kv-item">
            <div class="kv-label">Pipeline</div>
            <div class="kv-value">${escapeHtml(pipeline.id || "—")}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Frecuencia</div>
            <div class="kv-value">${escapeHtml(pipeline.frecuencia || "—")}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Clave de negocio</div>
            <div class="kv-value">${escapeHtml(pipeline.clave_negocio || "—")}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Auditoría</div>
            <div class="kv-value">${escapeHtml(pipeline.columna_auditoria || "—")}</div>
          </div>
        </div>
        <div class="rule-box">
          <h3>Regla de negocio: tipo_cliente</h3>
          <ul class="rule-list">
            ${reglasHtml}
            <li>Vacío / nulo / otro &rarr; <strong>${escapeHtml(defaultTipo)}</strong></li>
          </ul>
        </div>
        <div class="rule-box">
          <h3>Limpieza y calidad</h3>
          <ul class="rule-list">
            <li><code>id_cliente</code>: <code>TRIM + UPPER</code> obligatorio en clientes y ventas.</li>
            <li><code>razon_social</code>: colapsar espacios dobles; vacío &rarr; <code>'SIN INFORMACION'</code>.</li>
            <li><code>fecha_carga</code>: asignada desde parámetro <code>p_fecha_carga</code>.</li>
            <li><code>monto_unitario</code> vacío: se imputa <code>0.00</code> con advertencia <code>QC-04</code>.</li>
          </ul>
        </div>
      `;
    }

    const specRaw = document.getElementById("spec-raw");
    if (specRaw) {
      specRaw.textContent = (bundle.specs && bundle.specs.doc_funcional_md) || "";
    }

    renderCsvTable(bundle);
  }

  function renderCsvTable(bundle) {
    const wrap = document.getElementById("csv-table-wrap");
    if (!wrap) return;

    const rawCsv =
      state.csvKey === "ventas"
        ? (bundle.specs && bundle.specs.muestra_ventas_csv) || ""
        : (bundle.specs && bundle.specs.muestra_clientes_csv) || "";
    const parsed = parseCsv(rawCsv);

    if (!parsed.headers.length) {
      wrap.innerHTML = "<p>No hay filas para mostrar.</p>";
      return;
    }

    const thead = parsed.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
    const tbody = parsed.rows
      .map((row) => {
        const tds = parsed.headers
          .map((_h, idx) => {
            const val = row[idx] !== undefined ? row[idx] : "";
            const isEmpty = val.trim() === "";
            const hasExtraSpaces = !isEmpty && (val !== val.trim() || val.includes("  "));
            if (isEmpty) {
              return `<td class="cell-null" title="Valor nulo o vacío">&lt;vacío&gt;</td>`;
            }
            if (hasExtraSpaces) {
              const shown = escapeHtml(val).replace(/ /g, "·");
              return `<td class="cell-edge" title="Espacios extra detectados">${shown}</td>`;
            }
            return `<td>${escapeHtml(val)}</td>`;
          })
          .join("");
        return `<tr>${tds}</tr>`;
      })
      .join("");

    wrap.innerHTML = `<table class="data-table"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>`;
  }

  function renderContractStep(bundle) {
    const contract = bundle.contract || {};
    const profile = (contract.perfiles_salida && contract.perfiles_salida[state.engine]) || {};

    const patternBanner = document.getElementById("pattern-banner");
    if (patternBanner) {
      patternBanner.innerHTML = `
        <span class="label">Patrón aplicado &bull; ${escapeHtml(profile.etiqueta || state.engine)}</span>
        ${escapeHtml(profile.patron_aplicado || "Contrato JSON intermedio")}
      `;
    }

    const limitBanner = document.getElementById("honest-limit-banner");
    if (limitBanner) {
      limitBanner.innerHTML = `<strong>Límite honesto:</strong> ${escapeHtml(profile.limite_honesto || "")}`;
    }

    const contractCode = document.getElementById("contract-code");
    if (contractCode) {
      contractCode.innerHTML = highlightJson(JSON.stringify(contract, null, 2));
    }
  }

  function getActiveArtifact(bundle) {
    const artifacts = bundle.artifacts || {};
    if (state.engine === "powercenter") return artifacts.powercenter;
    if (state.engine === "ssis") return artifacts.ssis;
    return state.abinitioKey === "abinitio_xfr" ? artifacts.abinitio_xfr : artifacts.abinitio_dml;
  }

  function renderArtifactStep(bundle) {
    const artifact = getActiveArtifact(bundle);
    const profile = (bundle.contract && bundle.contract.perfiles_salida && bundle.contract.perfiles_salida[state.engine]) || {};
    const abiToggle = document.getElementById("abinitio-file-toggle");
    if (abiToggle) {
      abiToggle.hidden = state.engine !== "abinitio";
    }

    if (!artifact) return;

    const titleEl = document.getElementById("artifact-title");
    const pathEl = document.getElementById("artifact-path");
    const noticeEl = document.getElementById("artifact-notice");
    const codeEl = document.getElementById("artifact-code");

    if (titleEl) titleEl.textContent = artifact.filename;
    if (pathEl) pathEl.textContent = artifact.path;
    if (noticeEl) noticeEl.textContent = profile.limite_honesto || "";

    if (codeEl) {
      if (artifact.language === "xml") {
        codeEl.innerHTML = highlightXml(artifact.content || "");
      } else if (artifact.language === "abinitio") {
        codeEl.innerHTML = highlightAbInitio(artifact.content || "");
      } else {
        codeEl.textContent = artifact.content || "";
      }
    }

    renderChecklist(bundle.validation_report);
  }

  function renderChecklist(report) {
    const summaryEl = document.getElementById("checklist-summary");
    const listEl = document.getElementById("checklist-items");
    const metaEl = document.getElementById("checklist-meta");
    if (!summaryEl || !listEl || !metaEl) return;

    if (!report || !Array.isArray(report.checks)) {
      summaryEl.innerHTML = `<span class="pill pill-fail">Sin datos de reporte</span>`;
      listEl.innerHTML = "";
      metaEl.textContent = "Ejecutá python scripts/validate_artifacts.py";
      return;
    }

    // Mostrar verificaciones propias del motor actual + consistencia cruzada
    const filtered = report.checks.filter(
      (chk) => chk.artifact === state.engine || chk.artifact === "cross"
    );

    const passed = filtered.filter((c) => c.status === "pass").length;
    const warnings = filtered.filter((c) => c.status === "warn").length;
    const failed = filtered.filter((c) => c.status === "fail").length;

    summaryEl.innerHTML = `
      <span class="pill pill-pass">${passed} OK</span>
      <span class="pill pill-warn">${warnings} WARN</span>
      <span class="pill pill-fail">${failed} FAIL</span>
    `;

    listEl.innerHTML = filtered
      .map(
        (chk) => `
          <li class="check-item status-${escapeHtml(chk.status)}">
            <div class="check-top">
              <span class="check-id">${escapeHtml(chk.id)} &bull; ${escapeHtml(chk.artifact === "cross" ? "cruzado" : chk.artifact)}</span>
              <span class="check-badge ${escapeHtml(chk.status)}">${escapeHtml(chk.status)}</span>
            </div>
            <div class="check-label">${escapeHtml(chk.label)}</div>
            <div class="check-detail">${escapeHtml(chk.detail)}</div>
          </li>
        `
      )
      .join("");

    metaEl.textContent = `${report.validator} · Python ${report.python_version} · ${report.generated_at}`;
  }

  function syncActiveUi(bundle) {
    document.querySelectorAll(".engine-tab").forEach((btn) => {
      const active = btn.dataset.engine === state.engine;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll(".step-btn").forEach((btn) => {
      const active = btn.dataset.step === state.step;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll("[data-step-view]").forEach((panel) => {
      panel.hidden = panel.dataset.stepView !== state.step;
    });

    document.querySelectorAll("[data-csv]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.csv === state.csvKey);
    });

    document.querySelectorAll("[data-abi]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.abi === state.abinitioKey);
    });

    if (!bundle) return;
    renderSpecStep(bundle);
    renderContractStep(bundle);
    renderArtifactStep(bundle);
  }

  function init() {
    renderFooterLinks();

    const bundle = window.ETL_POC_BUNDLE || null;
    const errorBox = document.getElementById("bundle-error");

    if (!bundle) {
      if (errorBox) errorBox.hidden = false;
      const globalCard = document.getElementById("global-status-card");
      if (globalCard) {
        globalCard.classList.add("is-fail");
        const val = globalCard.querySelector(".status-summary-value");
        if (val) val.textContent = "Sin bundle.js";
      }
      return;
    }

    renderGlobalStatus(bundle.validation_report);
    syncActiveUi(bundle);

    // Eventos de pestañas de motor
    document.querySelectorAll(".engine-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.engine = btn.dataset.engine;
        syncActiveUi(bundle);
      });
    });

    // Eventos de pasos
    document.querySelectorAll(".step-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.step = btn.dataset.step;
        syncActiveUi(bundle);
      });
    });

    // Selector de muestras CSV
    document.querySelectorAll("[data-csv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.csvKey = btn.dataset.csv;
        syncActiveUi(bundle);
      });
    });

    // Selector .dml / .xfr dentro de Ab Initio
    document.querySelectorAll("[data-abi]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.abinitioKey = btn.dataset.abi;
        syncActiveUi(bundle);
      });
    });

    // Botones copiar y descargar
    const btnCopySpec = document.getElementById("btn-copy-spec");
    if (btnCopySpec) {
      btnCopySpec.addEventListener("click", () => {
        copyText((bundle.specs && bundle.specs.doc_funcional_md) || "", "doc_funcional.md");
      });
    }

    const btnCopyContract = document.getElementById("btn-copy-contract");
    if (btnCopyContract) {
      btnCopyContract.addEventListener("click", () => {
        copyText(JSON.stringify(bundle.contract || {}, null, 2), "etl_contract.json");
      });
    }

    const btnDownloadContract = document.getElementById("btn-download-contract");
    if (btnDownloadContract) {
      btnDownloadContract.addEventListener("click", () => {
        downloadFile(
          "etl_contract.json",
          JSON.stringify(bundle.contract || {}, null, 2) + "\n",
          "application/json;charset=utf-8"
        );
      });
    }

    const btnCopyArtifact = document.getElementById("btn-copy-artifact");
    if (btnCopyArtifact) {
      btnCopyArtifact.addEventListener("click", () => {
        const artifact = getActiveArtifact(bundle);
        if (artifact) copyText(artifact.content || "", artifact.filename);
      });
    }

    const btnDownloadArtifact = document.getElementById("btn-download-artifact");
    if (btnDownloadArtifact) {
      btnDownloadArtifact.addEventListener("click", () => {
        const artifact = getActiveArtifact(bundle);
        if (!artifact) return;
        const mime =
          artifact.language === "xml"
            ? "application/xml;charset=utf-8"
            : "text/plain;charset=utf-8";
        downloadFile(artifact.filename, artifact.content || "", mime);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
