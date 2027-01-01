const { __ } = require("@wordpress/i18n");
const { applyFilters } = require("@wordpress/hooks");

/* A public, content-addressed copy of the exact archived terms must be on this site.
 * A missing file, an HTML fallback or a stale export must stop checkout. */
async function confirmContract(details) {
  if (!/^[a-f0-9]{64}$/.test(details.sha256) ||
      ![details.version, details.language, details.description, details.terms, details.immediate, details.acknowledgement]
        .every(value => typeof value === "string" && value.trim())) throw Error("Invalid terms");
  const url = "/terms/" + details.sha256 + ".pdf";
  const response = await fetch(url, { credentials: "omit", redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw Error("Terms unavailable");
  const bytes = await response.arrayBuffer();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    n => n.toString(16).padStart(2, "0")).join("");
  if (hash !== details.sha256) throw Error("Terms changed");
  const pdf = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  try {
    return await showDeclarations(details, pdf, false);
  } finally {
    URL.revokeObjectURL(pdf);
  }
}

// A preview has no payment callback and can never produce a positive acceptance.
function previewContract(details, termsPath) {
  return showDeclarations(details, termsPath, true);
}

async function showDeclarations(details, termsUrl, preview) {
  // An extended contract must be understood by the site before it can be accepted.
  // Filters may supply text and a same-origin privacy link, never HTML or declarations.
  let extra;
  if (details.schema !== undefined) {
    if (typeof details.termsLanguage !== "string" || !/^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/i.test(details.termsLanguage))
      throw Error("Invalid contract language");
    extra = applyFilters("smartcloudCommerce.contractPresentation", null, { ...details });
    if (!extra || !Array.isArray(extra.paragraphs) || !extra.paragraphs.length ||
        !extra.paragraphs.every(line => typeof line === "string" && line.trim()) ||
        ![details.notice, details.button].every(text => typeof text === "string" && text.trim()) ||
        typeof extra.privacyPath !== "string" || !/^\/(?!\/)[a-z0-9_./%-]+$/i.test(extra.privacyPath))
      throw Error("Invalid contract context");
  }
  const dialog = document.createElement("dialog");
  dialog.className = "sc-commerce-contract";
  const add = (tag, text, parent = dialog) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  const title = __("Purchase terms", "smartcloud-commerce");
  dialog.setAttribute("aria-label", title);
  const close = add("button", "×");
  close.type = "button";
  close.setAttribute("aria-label", __("Close", "smartcloud-commerce"));
  add("h2", title);
  if (preview) add("p", __("Preview only. Your choices are not saved and no payment will be taken.", "smartcloud-commerce"));
  const copy = add("section", "");
  copy.lang = details.language;
  add("p", details.description, copy);
  if (extra) for (const text of extra.paragraphs) add("p", text, copy);
  const pageLanguage = document.documentElement.lang.split("-")[0].toLowerCase();
  const termsLanguage = details.termsLanguage || details.language;
  if (pageLanguage && termsLanguage.split("-")[0].toLowerCase() !== pageLanguage)
    add("p", __("The terms are in another language. Continue only if you understand and accept them.", "smartcloud-commerce"));
  const link = add("a", (preview ? __("Terms", "smartcloud-commerce") : __("Terms (PDF)", "smartcloud-commerce")) + " · " + details.version);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.href = termsUrl;
  if (extra) {
    const privacy = add("a", __("Privacy notice", "smartcloud-commerce"));
    privacy.href = extra.privacyPath;
    privacy.target = "_blank";
    privacy.rel = "noopener noreferrer";
    add("p", details.notice).lang = details.language;
  }
  const form = add("form", "");
  const checks = [details.terms, details.immediate, details.acknowledgement].map(text => {
    const label = add("label", "", form);
    label.lang = details.language;
    const input = add("input", "", label);
    input.type = "checkbox";
    input.autocomplete = "off";
    input.required = true;
    add("span", text, label);
    return input;
  });
  const button = add("button", preview
    ? __("Finish preview", "smartcloud-commerce")
    : extra ? details.button : __("Continue to payment", "smartcloud-commerce"), form);
  button.type = "submit";
  button.disabled = true;
  form.onchange = () => { button.disabled = !checks.every(n => n.checked); };
  document.body.append(dialog);
  try {
    return await new Promise(resolve => {
      dialog.onclose = () => resolve(false);
      close.onclick = () => dialog.close();
      form.onsubmit = e => {
        e.preventDefault();
        if (checks.every(n => n.checked)) resolve(!preview);
      };
      dialog.showModal();
    });
  } finally {
    dialog.close();
    dialog.remove();
  }
}
module.exports = { confirmContract, previewContract };
