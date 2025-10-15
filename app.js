// ======= CONFIG (tus datos) =======
const CLOUD_NAME    = "dvl8ryfpx";
const UPLOAD_PRESET = "unsigned_crm";
// ==================================

const $ = (s) => document.querySelector(s);
const statusEl = $("#status");
const resultEl = $("#resultHtml");
const previewEl = $("#preview");

function setStatus(msg, type = "") {
  statusEl.textContent = msg || "";
  statusEl.className = type === "error" ? "err" : type === "ok" ? "ok" : "muted";
}
function setPreview(html) {
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  previewEl.src = url;
}
function showCfgWarning() {
  const warn = $("#cfgWarn");
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    warn.style.display = "block";
    warn.innerHTML = "⚠️ Configurá CLOUD_NAME y UPLOAD_PRESET en <code>app.js</code>.";
  } else {
    warn.style.display = "none";
  }
}
function optimize(url) {
  return url.replace("/upload/", "/upload/f_auto,q_auto,c_scale,w_600/");
}
async function uploadToCloudinary(file) {
  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`;
  const form = new FormData();
  form.append("upload_preset", UPLOAD_PRESET);
  form.append("file", file);
  const resp = await fetch(url, { method: "POST", body: form });
  if (!resp.ok) {
    const t = await resp.text();
    throw new Error("Error Cloudinary: " + t);
  }
  const data = await resp.json();
  return data.secure_url || data.url;
}
function buildEmailHTML(headerUrl, cuerpoUrl, footerUrl, bodyLink) {
  return [
    '<!DOCTYPE html>',
    '<html lang="es">',
    "<head>",
    '  <meta charset="UTF-8">',
    "  <title>Maipú crece en obras</title>",
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
    "</head>",
    '<body style="margin:0; padding:0; background-color:#ffffff;">',
    '  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff;">',
    '    <tr><td align="center">',
    '      <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; border-collapse:collapse; background-color:#ffffff;">',
    '        <tr><td align="center">',
    `          <img src="${headerUrl}" alt="Header Municipalidad" style="display:block; width:100%; max-width:600px; height:auto;">`,
    "        </td></tr>",
    '        <tr><td align="center">',
    bodyLink
      ? `          <a href="${bodyLink}" target="_blank" style="text-decoration:none; border:0; outline:0; display:inline-block;">`
      : "",
    `            <img src="${cuerpoUrl}" alt="Maipú crece en obras" style="display:block; width:100%; max-width:600px; height:auto; border:0; outline:0;">`,
    bodyLink ? "          </a>" : "",
    "        </td></tr>",
    '        <tr><td align="center">',
    `          <img src="${footerUrl}" alt="Footer Municipalidad" style="display:block; width:100%; max-width:600px; height:auto;">`,
    "        </td></tr>",
    "      </table>",
    "    </td></tr>",
    "  </table>",
    "</body>",
    "</html>",
  ].join("\n");
}

// Botones
$("#btnReset").addEventListener("click", () => {
  resultEl.value = "";
  setStatus("");
  setPreview("<!doctype html><title>Vista previa</title><p style='font:14px system-ui;padding:16px;color:#65738a'>Subí imágenes y generá el HTML para ver una vista previa aquí.</p>");
});
$("#btnCopiar").addEventListener("click", async () => {
  if (!resultEl.value.trim()) return;
  try { await navigator.clipboard.writeText(resultEl.value); setStatus("HTML copiado ✅","ok"); }
  catch { setStatus("No se pudo copiar automáticamente.","error"); }
});
$("#btnDescargar").addEventListener("click", () => {
  const html = resultEl.value.trim();
  if (!html) { setStatus("No hay HTML para descargar.","error"); return; }
  const name = ($("#fileName").value || "maipu-mail.html").replace(/[\\/:*?"<>|]+/g,"_");
  const blob = new Blob([html], {type:"text/html;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  setStatus(`Descargado: ${name}`,"ok");
});
$("#btnGenerar").addEventListener("click", async () => {
  const header = $("#headerFile").files[0];
  const cuerpo = $("#cuerpoFile").files[0];
  const footer = $("#footerFile").files[0];
  const bodyLink = $("#bodyLink").value.trim();
  if (!header || !cuerpo || !footer) { setStatus("Subí Header, Cuerpo y Footer (los 3).","error"); return; }
  try {
    setStatus("Subiendo imágenes a Cloudinary…");
    const [h0,c0,f0] = await Promise.all([ uploadToCloudinary(header), uploadToCloudinary(cuerpo), uploadToCloudinary(footer) ]);
    const H = optimize(h0), C = optimize(c0), F = optimize(f0);
    const html = buildEmailHTML(H, C, F, bodyLink);
    resultEl.value = html; setPreview(html); setStatus("HTML generado ✅ (imágenes públicas)", "ok");
  } catch (e) { console.error(e); setStatus(e.message || "Error subiendo imágenes","error"); }
});

// Inicial
showCfgWarning();
setPreview("<!doctype html><title>Vista previa</title><p style='font:14px system-ui;padding:16px;color:#65738a'>Subí imágenes y generá el HTML para ver una vista previa aquí.</p>");
