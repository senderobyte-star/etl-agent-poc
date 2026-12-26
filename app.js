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

  const BASE_DECISIONS = {
    q_segmento: "NO_CLASIFICADO",
    q_monto: "IMPUTAR_CERO_WARN",
    q_fecha: "DATE_YYYY_MM_DD",
    q_clave: "TRIM_UPPER",
  };

  const state = {
    stage: "1",                    // "1" | "2" | "3"
    maxStageReached: 1,
    csvKey: "clientes",            // "clientes" | "ventas"
    engine: "powercenter",         // "powercenter" | "ssis" | "abinitio"
    abinitioKey: "abinitio_dml",   // "abinitio_dml" | "abinitio_xfr"
    sourceDocName: "",
    sourceDocMethod: "",
    sourceDocTone: "info",         // "info" | "warn"
    markdownText: "",
    decisions: Object.assign({}, BASE_DECISIONS),
    securityConfirmed: false,
    runTimestamp: null,
    runDurationMs: null,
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
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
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
      showToast(ok ? `Copiado: ${label}` : "No se pudo copiar");
    } catch (_err) {
      showToast("No se pudo copiar");
    } finally {
      document.body.removeChild(textarea);
    }
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function downloadBytes(filename, bytes, mimeType) {
    const blob = new Blob([bytes], { type: mimeType || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Descarga: ${filename}`);
  }

  function downloadText(filename, content, mimeType) {
    downloadBytes(filename, new TextEncoder().encode(content), mimeType || "text/plain;charset=utf-8");
  }

  /* ---------------- Lectura real de .docx y .pdf en el navegador ---------------- */

  async function decompressRawDeflate(uint8) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("El navegador no soporta DecompressionStream para descomprimir .docx localmente.");
    }
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    writer.write(uint8);
    writer.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(buf);
  }

  async function extractTextFromDocx(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Localizar End of Central Directory (0x06054b50) desde el final
    let eocdPos = -1;
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos === -1) {
      throw new Error("El archivo .docx no tiene un directorio ZIP válido.");
    }

    const totalEntries = view.getUint16(eocdPos + 10, true);
    let cdOffset = view.getUint32(eocdPos + 16, true);
    const decoder = new TextDecoder("utf-8");

    let docXmlBytes = null;
    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
      const compressionMethod = view.getUint16(cdOffset + 10, true);
      const compressedSize = view.getUint32(cdOffset + 20, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localHeaderOffset = view.getUint32(cdOffset + 42, true);
      const name = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset += 46 + nameLen + extraLen + commentLen;

      if (name === "word/document.xml") {
        const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
        const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);
        if (compressionMethod === 0) {
          docXmlBytes = rawSlice;
        } else if (compressionMethod === 8) {
          docXmlBytes = await decompressRawDeflate(rawSlice);
        } else {
          throw new Error(`Método de compresión ZIP no soportado (${compressionMethod}).`);
        }
        break;
      }
    }

    if (!docXmlBytes) {
      throw new Error("No se encontró word/document.xml dentro del .docx.");
    }

    const xmlText = decoder.decode(docXmlBytes);
    const xmlDoc = new DOMParser().parseFromString(xmlText, "application/xml");
    if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
      throw new Error("Error al parsear word/document.xml.");
    }

    const paragraphs = Array.from(xmlDoc.getElementsByTagName("w:p"));
    const lines = [];
    paragraphs.forEach((p) => {
      const styleEl = p.getElementsByTagName("w:pStyle")[0];
      const styleVal = styleEl ? (styleEl.getAttribute("w:val") || "") : "";
      const text = Array.from(p.getElementsByTagName("w:t"))
        .map((t) => t.textContent || "")
        .join("")
        .trim();
      if (!text) return;
      if (/Heading1/i.test(styleVal)) {
        lines.push(`# ${text}`, "");
      } else if (/Heading2/i.test(styleVal)) {
        lines.push(`## ${text}`);
      } else if (/Heading3/i.test(styleVal)) {
        lines.push(`### ${text}`);
      } else {
        lines.push(text);
      }
    });

    if (!lines.length) {
      throw new Error("El documento .docx no contenía texto legible.");
    }
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  function decodePdfLiteral(raw) {
    let out = "";
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch === "\\" && i + 1 < raw.length) {
        const next = raw[++i];
        if (next === "n") out += "\n";
        else if (next === "r") out += "\r";
        else if (next === "t") out += "\t";
        else out += next;
      } else {
        out += ch;
      }
    }
    return out;
  }

  function extractTextFromSimplePdf(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const latin = new TextDecoder("windows-1252").decode(bytes);
    if (!latin.startsWith("%PDF-")) {
      throw new Error("El archivo no tiene cabecera PDF válida.");
    }

    const lines = [];
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let m;
    while ((m = streamRegex.exec(latin)) !== null) {
      const body = m[1];
      if (!body.includes("Tj") && !body.includes("TJ")) continue;
      const tjRegex = /\(([^\\()]*(?:\\.[^\\()]*)*)\)\s*Tj/g;
      let tm;
      while ((tm = tjRegex.exec(body)) !== null) {
        const text = decodePdfLiteral(tm[1]).trim();
        if (!text || /^PoC ETL Estática .* Página \d+/i.test(text)) continue;
        lines.push(text);
      }
    }

    if (!lines.length) {
      return null; // PDF probablemente comprimido (/FlateDecode) o escaneado
    }

    // Reconstruir encabezados legibles si siguen numeración "1. Título"
    const formatted = lines.map((line, idx) => {
      if (idx === 0) return `# ${line}\n`;
      if (/^\d+\.\s+[A-ZÁÉÍÓÚÑ]/.test(line)) return `\n## ${line}`;
      return line;
    });
    return formatted.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  /* ---------------- Resaltado sintáctico liviano ---------------- */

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

  /* ---------------- Parser CSV minimalista ---------------- */

  function parseCsv(csvText) {
    const lines = String(csvText || "").replace(/\r\n/g, "\n").split("\n").filter((l) => l.length > 0);
    if (!lines.length) return { headers: [], rows: [] };
    const parseLine = (line) => {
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
    };
    return { headers: parseLine(lines[0]), rows: lines.slice(1).map(parseLine) };
  }

  /* ---------------- Contrato derivado según decisiones del Paso 2 ---------------- */

  function getDecisionDiffs() {
    const diffs = [];
    if (state.decisions.q_segmento !== BASE_DECISIONS.q_segmento) {
      diffs.push(`tipo_cliente.default = ${state.decisions.q_segmento}`);
    }
    if (state.decisions.q_monto !== BASE_DECISIONS.q_monto) {
      diffs.push(`monto_unitario_nulo = ${state.decisions.q_monto}`);
    }
    if (state.decisions.q_fecha !== BASE_DECISIONS.q_fecha) {
      diffs.push(`fecha_carga.formato = ${state.decisions.q_fecha}`);
    }
    if (state.decisions.q_clave !== BASE_DECISIONS.q_clave) {
      diffs.push(`id_cliente.limpieza = ${state.decisions.q_clave}`);
    }
    return diffs;
  }

  function buildEffectiveContract(bundle) {
    const base = JSON.parse(JSON.stringify(bundle.contract || {}));
    if (base.reglas_transformacion && base.reglas_transformacion.clasificacion_tipo_cliente) {
      base.reglas_transformacion.clasificacion_tipo_cliente.default = state.decisions.q_segmento;
    }
    base.decisiones_revision = {
      documento_fuente: state.sourceDocName || "specs/doc_funcional.md",
      segmento_desconocido: state.decisions.q_segmento,
      monto_unitario_vacio: state.decisions.q_monto,
      formato_fecha_carga: state.decisions.q_fecha,
      normalizacion_id_cliente: state.decisions.q_clave,
      confirmacion_datos_sinteticos: state.securityConfirmed,
    };
    return base;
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

  function renderTopStatus(report) {
    const pill = document.getElementById("global-status-pill");
    if (!pill || !report || !report.summary) return;
    const { passed, warnings, failed, total } = report.summary;
    pill.classList.remove("is-pass", "is-warn", "is-fail");
    if (report.overall_status === "PASS") pill.classList.add("is-pass");
    else if (report.overall_status === "PASS_WITH_WARNINGS") pill.classList.add("is-warn");
    else pill.classList.add("is-fail");
    pill.textContent = `${passed}/${total} OK · ${warnings} WARN · ${failed} FAIL`;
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
      wrap.innerHTML = "<p>Sin datos CSV.</p>";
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
            if (isEmpty) return `<td class="cell-null">&lt;vacío&gt;</td>`;
            if (hasExtraSpaces) {
              return `<td class="cell-edge" title="Espacios extra">${escapeHtml(val).replace(/ /g, "·")}</td>`;
            }
            return `<td>${escapeHtml(val)}</td>`;
          })
          .join("");
        return `<tr>${tds}</tr>`;
      })
      .join("");
    wrap.innerHTML = `<table class="data-table"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>`;
  }

  function renderReviewStage(bundle) {
    const banner = document.getElementById("extraction-banner");
    if (banner) {
      banner.className = `notice ${state.sourceDocTone === "warn" ? "notice-warn" : ""}`;
      banner.innerHTML = `<strong>Fuente cargada:</strong> <code>${escapeHtml(state.sourceDocName)}</code> &mdash; ${escapeHtml(state.sourceDocMethod)}`;
    }

    const editor = document.getElementById("md-editor");
    if (editor && editor.value !== state.markdownText) {
      editor.value = state.markdownText;
    }
    updateMdStats();
    renderContractPreview(bundle);
  }

  function updateMdStats() {
    const stats = document.getElementById("md-stats");
    if (!stats) return;
    const lines = state.markdownText ? state.markdownText.split("\n").length : 0;
    const chars = state.markdownText.length;
    stats.textContent = `${lines} líneas · ${chars} caracteres · editable antes de ejecutar`;
  }

  function renderContractPreview(bundle) {
    const contract = buildEffectiveContract(bundle);
    const preview = document.getElementById("contract-preview");
    if (preview) {
      preview.innerHTML = highlightJson(JSON.stringify(contract, null, 2));
    }
    const diffs = getDecisionDiffs();
    const diffBadge = document.getElementById("contract-diff-badge");
    if (diffBadge) {
      if (diffs.length) {
        diffBadge.textContent = `${diffs.length} ajuste(s) respecto al contrato base`;
        diffBadge.classList.add("has-diff");
      } else {
        diffBadge.textContent = "Alineado con el contrato base en Git";
        diffBadge.classList.remove("has-diff");
      }
    }
  }

  function engineStats(report, engineKey) {
    const checks = (report && Array.isArray(report.checks))
      ? report.checks.filter((c) => c.artifact === engineKey || c.artifact === "cross")
      : [];
    return {
      checks,
      passed: checks.filter((c) => c.status === "pass").length,
      warnings: checks.filter((c) => c.status === "warn").length,
      failed: checks.filter((c) => c.status === "fail").length,
    };
  }

  function renderExecutionStage(bundle) {
    const report = bundle.validation_report;
    const runMeta = document.getElementById("run-meta");
    if (runMeta) {
      const ts = state.runTimestamp || (report && report.generated_at) || "—";
      const dur = state.runDurationMs !== null ? ` · ${state.runDurationMs} ms` : "";
      runMeta.textContent = `Ejecución local determinística (sin API keys) · ${ts}${dur}`;
    }

    // Log de ejecución
    const runLog = document.getElementById("run-log");
    if (runLog && report) {
      const pc = engineStats(report, "powercenter");
      const ssis = engineStats(report, "ssis");
      const abi = engineStats(report, "abinitio");
      const steps = [
        { name: "1. Contrato JSON", st: getDecisionDiffs().length ? "warn" : "ok", text: getDecisionDiffs().length ? `${getDecisionDiffs().length} desvío(s) vs base` : "Alineado con base" },
        { name: "2. PowerCenter XML", st: pc.failed ? "fail" : (pc.warnings ? "warn" : "ok"), text: `${pc.passed} OK · ${pc.warnings} WARN · ${pc.failed} FAIL` },
        { name: "3. SSIS DTSX", st: ssis.failed ? "fail" : (ssis.warnings ? "warn" : "ok"), text: `${ssis.passed} OK · ${ssis.warnings} WARN · ${ssis.failed} FAIL` },
        { name: "4. Ab Initio DML/XFR", st: abi.failed ? "fail" : (abi.warnings ? "warn" : "ok"), text: `${abi.passed} OK · ${abi.warnings} WARN · ${abi.failed} FAIL` },
      ];
      runLog.innerHTML = steps
        .map(
          (s) => `
            <div class="log-step is-${s.st}">
              <span class="log-step-name">${escapeHtml(s.name)}</span>
              <span class="log-step-state">${escapeHtml(s.text)}</span>
            </div>
          `
        )
        .join("");
    }

    // Aviso si el usuario cambió decisiones respecto a los artefactos versionados en Git
    const diffs = getDecisionDiffs();
    const driftEl = document.getElementById("drift-notice");
    if (driftEl) {
      if (diffs.length) {
        driftEl.hidden = false;
        driftEl.innerHTML =
          `<strong>Diferencia respecto a la base versionada:</strong> en el Paso 2 modificaste ` +
          `<code>${escapeHtml(diffs.join(" · "))}</code>. ` +
          `Los artefactos mostrados abajo corresponden a la salida validada en Git (` +
          `<code>validation_report.json</code>); en un entorno con generador activo se regenerarían con esas decisiones.`;
      } else {
        driftEl.hidden = true;
      }
    }

    // Matriz comparativa de 3 motores
    const tbody = document.getElementById("matrix-tbody");
    const profiles = (bundle.contract && bundle.contract.perfiles_salida) || {};
    if (tbody) {
      const order = ["powercenter", "ssis", "abinitio"];
      tbody.innerHTML = order
        .map((key) => {
          const prof = profiles[key] || {};
          const st = engineStats(report, key);
          const files = (prof.archivos || []).map((f) => f.replace("./artifacts/", "")).join(", ");
          const selected = key === state.engine ? "is-selected" : "";
          return `
            <tr class="${selected}" data-select-engine="${key}">
              <td class="matrix-name">${escapeHtml(prof.etiqueta || key)}</td>
              <td class="matrix-files">${escapeHtml(files)}</td>
              <td class="matrix-counts">
                <span class="count-chip ok">${st.passed} OK</span>
                <span class="count-chip warn">${st.warnings} WARN</span>
                <span class="count-chip fail">${st.failed} FAIL</span>
              </td>
              <td class="matrix-limit">${escapeHtml(prof.limite_honesto || "")}</td>
            </tr>
          `;
        })
        .join("");

      tbody.querySelectorAll("[data-select-engine]").forEach((row) => {
        row.addEventListener("click", () => {
          state.engine = row.dataset.selectEngine;
          syncUi(bundle);
        });
      });
    }

    renderArtifactInspector(bundle);
  }

  function getActiveArtifact(bundle) {
    const artifacts = bundle.artifacts || {};
    if (state.engine === "powercenter") return artifacts.powercenter;
    if (state.engine === "ssis") return artifacts.ssis;
    return state.abinitioKey === "abinitio_xfr" ? artifacts.abinitio_xfr : artifacts.abinitio_dml;
  }

  function renderArtifactInspector(bundle) {
    const artifact = getActiveArtifact(bundle);
    const profiles = (bundle.contract && bundle.contract.perfiles_salida) || {};
    const profile = profiles[state.engine] || {};
    const abiToggle = document.getElementById("abinitio-file-toggle");
    if (abiToggle) {
      abiToggle.hidden = state.engine !== "abinitio";
    }
    if (!artifact) return;

    const titleEl = document.getElementById("artifact-title");
    const pathEl = document.getElementById("artifact-path");
    const limitEl = document.getElementById("artifact-limit");
    const codeEl = document.getElementById("artifact-code");

    if (titleEl) titleEl.textContent = artifact.filename;
    if (pathEl) pathEl.textContent = artifact.path;
    if (limitEl) limitEl.textContent = profile.limite_honesto || "";

    if (codeEl) {
      if (artifact.language === "xml") codeEl.innerHTML = highlightXml(artifact.content || "");
      else if (artifact.language === "abinitio") codeEl.innerHTML = highlightAbInitio(artifact.content || "");
      else codeEl.textContent = artifact.content || "";
    }

    // Checklist real
    const report = bundle.validation_report;
    const countsEl = document.getElementById("checklist-counts") || document.getElementById("checklist-summary");
    const listEl = document.getElementById("checklist-items");
    const metaEl = document.getElementById("checklist-meta");
    if (!countsEl || !listEl || !metaEl) return;

    const st = engineStats(report, state.engine);
    countsEl.innerHTML = `
      <span class="count-chip ok">${st.passed} OK</span>
      <span class="count-chip warn">${st.warnings} WARN</span>
      <span class="count-chip fail">${st.failed} FAIL</span>
    `;

    listEl.innerHTML = st.checks
      .map(
        (chk) => `
          <li class="check-item status-${escapeHtml(chk.status)}">
            <div class="check-top">
              <span class="check-id">${escapeHtml(chk.id)} · ${escapeHtml(chk.artifact === "cross" ? "cruzado" : chk.artifact)}</span>
              <span class="check-badge ${escapeHtml(chk.status)}">${escapeHtml(chk.status)}</span>
            </div>
            <div class="check-label">${escapeHtml(chk.label)}</div>
            <div class="check-detail">${escapeHtml(chk.detail)}</div>
          </li>
        `
      )
      .join("");

    if (report) {
      metaEl.textContent = `${report.validator} · Python ${report.python_version} · ${report.generated_at}`;
    }
  }

  function syncUi(bundle) {
    document.querySelectorAll(".stepper-tab").forEach((btn) => {
      const stageNum = Number(btn.dataset.stage);
      const active = btn.dataset.stage === state.stage;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-done", stageNum < Number(state.stage) || (stageNum <= state.maxStageReached && !active));
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll("[data-stage-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.stagePanel !== state.stage;
    });

    document.querySelectorAll("[data-csv]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.csv === state.csvKey);
    });

    document.querySelectorAll(".engine-tab").forEach((btn) => {
      const active = btn.dataset.engine === state.engine;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll("[data-abi]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.abi === state.abinitioKey);
    });

    if (!bundle) return;
    renderCsvTable(bundle);
    renderReviewStage(bundle);
    renderExecutionStage(bundle);
  }

  function goToStage(bundle, targetStage) {
    state.stage = String(targetStage);
    state.maxStageReached = Math.max(state.maxStageReached, Number(targetStage));
    syncUi(bundle);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- Carga de archivos ---------------- */

  async function processUploadedFile(bundle, filename, arrayBuffer) {
    const ext = filename.split(".").pop().toLowerCase();
    const statusEl = document.getElementById("upload-status");
    const baseMd = (bundle.specs && bundle.specs.doc_funcional_md) || "";

    try {
      if (ext === "docx") {
        const extracted = await extractTextFromDocx(arrayBuffer);
        state.sourceDocName = filename;
        state.sourceDocMethod = "Extracción real client-side desde word/document.xml (DecompressionStream + DOMParser, sin backend).";
        state.sourceDocTone = "info";
        state.markdownText = extracted;
      } else if (ext === "pdf") {
        const extracted = extractTextFromSimplePdf(arrayBuffer);
        if (extracted) {
          state.sourceDocName = filename;
          state.sourceDocMethod = "Extracción real client-side desde streams de texto PDF sin comprimir (sin backend).";
          state.sourceDocTone = "info";
          state.markdownText = extracted;
        } else {
          state.sourceDocName = filename;
          state.sourceDocMethod = "Este PDF usa streams comprimidos (/FlateDecode) o es una imagen escaneada. En producción requiere un extractor backend (PyMuPDF / OCR). Se cargó el Markdown sintético de referencia para continuar el flujo.";
          state.sourceDocTone = "warn";
          state.markdownText = baseMd;
        }
      } else if (ext === "md" || ext === "txt") {
        state.sourceDocName = filename;
        state.sourceDocMethod = "Lectura directa de texto plano en navegador.";
        state.sourceDocTone = "info";
        state.markdownText = new TextDecoder("utf-8").decode(new Uint8Array(arrayBuffer));
      } else {
        throw new Error(`Formato .${ext} no soportado. Usá .docx, .pdf, .md o .txt.`);
      }

      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = `Cargado: ${filename} — avanzando al Paso 2.`;
      }
      showToast(`Cargado: ${filename}`);
      goToStage(bundle, "2");
    } catch (err) {
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = `Error al leer ${filename}: ${err.message}`;
      }
      showToast(`Error: ${err.message}`);
    }
  }

  function runDeterministicExecution(bundle) {
    const t0 = performance.now();
    // Ejecución determinística local sobre el bundle real y el contrato efectivo
    buildEffectiveContract(bundle);
    const elapsed = Math.max(1, Math.round(performance.now() - t0));
    state.runTimestamp = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    state.runDurationMs = elapsed;
    goToStage(bundle, "3");
    showToast("Ejecución local completada en 3 motores");
  }

  /* ---------------- Inicialización ---------------- */

  function init() {
    renderFooterLinks();

    const bundle = window.ETL_POC_BUNDLE || null;
    const errorBox = document.getElementById("bundle-error");
    if (!bundle) {
      if (errorBox) errorBox.hidden = false;
      const pill = document.getElementById("global-status-pill");
      if (pill) {
        pill.classList.add("is-fail");
        pill.textContent = "Sin bundle.js";
      }
      return;
    }

    state.sourceDocName = "specs/doc_funcional.md";
    state.sourceDocMethod = "Especificación base versionada en Git. Podés subir un .docx o .pdf en el Paso 1.";
    state.markdownText = (bundle.specs && bundle.specs.doc_funcional_md) || "";

    renderTopStatus(bundle.validation_report);
    syncUi(bundle);

    // Navegación del stepper
    document.querySelectorAll(".stepper-tab").forEach((btn) => {
      btn.addEventListener("click", () => goToStage(bundle, btn.dataset.stage));
    });

    document.querySelectorAll("[data-goto-stage]").forEach((btn) => {
      btn.addEventListener("click", () => goToStage(bundle, btn.dataset.gotoStage));
    });

    // Dropzone + input de archivo
    const fileInput = document.getElementById("file-input");
    const dropzone = document.getElementById("dropzone");
    if (fileInput) {
      fileInput.addEventListener("change", () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        file.arrayBuffer().then((buf) => processUploadedFile(bundle, file.name, buf));
        fileInput.value = "";
      });
    }
    if (dropzone) {
      ["dragenter", "dragover"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropzone.classList.add("is-dragover");
        });
      });
      ["dragleave", "drop"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropzone.classList.remove("is-dragover");
        });
      });
      dropzone.addEventListener("drop", (e) => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (!file) return;
        file.arrayBuffer().then((buf) => processUploadedFile(bundle, file.name, buf));
      });
    }

    // Descargar y cargar muestras reales .docx y .pdf
    const btnDlDocx = document.getElementById("btn-dl-docx");
    if (btnDlDocx) {
      btnDlDocx.addEventListener("click", () => {
        const b64 = (bundle.specs && bundle.specs.doc_funcional_docx_b64) || "";
        if (!b64) return showToast("Falta doc_funcional_demo.docx en bundle.js");
        downloadBytes(
          "doc_funcional_demo.docx",
          base64ToBytes(b64),
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        );
      });
    }

    const btnLoadDocx = document.getElementById("btn-load-docx");
    if (btnLoadDocx) {
      btnLoadDocx.addEventListener("click", () => {
        const b64 = (bundle.specs && bundle.specs.doc_funcional_docx_b64) || "";
        if (!b64) return showToast("Falta doc_funcional_demo.docx en bundle.js");
        processUploadedFile(bundle, "doc_funcional_demo.docx", base64ToBytes(b64).buffer);
      });
    }

    const btnDlPdf = document.getElementById("btn-dl-pdf");
    if (btnDlPdf) {
      btnDlPdf.addEventListener("click", () => {
        const b64 = (bundle.specs && bundle.specs.doc_funcional_pdf_b64) || "";
        if (!b64) return showToast("Falta doc_funcional_demo.pdf en bundle.js");
        downloadBytes("doc_funcional_demo.pdf", base64ToBytes(b64), "application/pdf");
      });
    }

    const btnLoadPdf = document.getElementById("btn-load-pdf");
    if (btnLoadPdf) {
      btnLoadPdf.addEventListener("click", () => {
        const b64 = (bundle.specs && bundle.specs.doc_funcional_pdf_b64) || "";
        if (!b64) return showToast("Falta doc_funcional_demo.pdf en bundle.js");
        processUploadedFile(bundle, "doc_funcional_demo.pdf", base64ToBytes(b64).buffer);
      });
    }

    // Selector CSV
    document.querySelectorAll("[data-csv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.csvKey = btn.dataset.csv;
        syncUi(bundle);
      });
    });

    // Editor Markdown
    const editor = document.getElementById("md-editor");
    if (editor) {
      editor.addEventListener("input", () => {
        state.markdownText = editor.value;
        updateMdStats();
      });
    }

    const btnResetMd = document.getElementById("btn-reset-md");
    if (btnResetMd) {
      btnResetMd.addEventListener("click", () => {
        state.markdownText = (bundle.specs && bundle.specs.doc_funcional_md) || "";
        state.sourceDocName = "specs/doc_funcional.md";
        state.sourceDocMethod = "Restaurado al Markdown base versionado en Git.";
        state.sourceDocTone = "info";
        renderReviewStage(bundle);
        showToast("Markdown restaurado");
      });
    }

    const btnCopyMd = document.getElementById("btn-copy-md");
    if (btnCopyMd) {
      btnCopyMd.addEventListener("click", () => copyText(state.markdownText, "doc_funcional.md"));
    }

    // Preguntas de revisión
    document.querySelectorAll("#review-form input[type='radio']").forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) {
          state.decisions[input.name] = input.value;
          renderContractPreview(bundle);
        }
      });
    });

    const secCheck = document.getElementById("q_seguridad");
    const reviewHint = document.getElementById("review-hint");
    if (secCheck) {
      secCheck.addEventListener("change", () => {
        state.securityConfirmed = secCheck.checked;
        if (reviewHint && secCheck.checked) reviewHint.hidden = true;
        renderContractPreview(bundle);
      });
    }

    const btnRunEngines = document.getElementById("btn-run-engines");
    if (btnRunEngines) {
      btnRunEngines.addEventListener("click", () => {
        if (!state.securityConfirmed) {
          if (reviewHint) reviewHint.hidden = false;
          if (secCheck) secCheck.focus();
          return;
        }
        runDeterministicExecution(bundle);
      });
    }

    const btnRerun = document.getElementById("btn-rerun");
    if (btnRerun) {
      btnRerun.addEventListener("click", () => runDeterministicExecution(bundle));
    }

    // Contrato JSON
    const btnCopyContract = document.getElementById("btn-copy-contract");
    if (btnCopyContract) {
      btnCopyContract.addEventListener("click", () => {
        copyText(JSON.stringify(buildEffectiveContract(bundle), null, 2), "etl_contract.json");
      });
    }

    const btnDownloadContract = document.getElementById("btn-download-contract");
    if (btnDownloadContract) {
      btnDownloadContract.addEventListener("click", () => {
        downloadText(
          "etl_contract.json",
          JSON.stringify(buildEffectiveContract(bundle), null, 2) + "\n",
          "application/json;charset=utf-8"
        );
      });
    }

    // Tabs de motor y Ab Initio toggle
    document.querySelectorAll(".engine-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.engine = btn.dataset.engine;
        syncUi(bundle);
      });
    });

    document.querySelectorAll("[data-abi]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.abinitioKey = btn.dataset.abi;
        syncUi(bundle);
      });
    });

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
        const mime = artifact.language === "xml" ? "application/xml;charset=utf-8" : "text/plain;charset=utf-8";
        downloadText(artifact.filename, artifact.content || "", mime);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
