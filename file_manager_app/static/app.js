const fileList = document.getElementById("fileList");
const modal = document.getElementById("modalBackdrop");
const form = document.getElementById("fileForm");
const nameInput = document.getElementById("fileName");
const contentInput = document.getElementById("fileContent");
const contentLabel = document.getElementById("contentLabel");
const modalTitle = document.getElementById("modalTitle");
const modalKicker = document.getElementById("modalKicker");
const modalDescription = document.getElementById("modalDescription");
const saveBtn = document.getElementById("saveBtn");
const toast = document.getElementById("toast");

let currentMode = "create";
let currentFilename = "";

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.className = `toast show${isError ? " error" : ""}`;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.className = "toast", 2800);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(timestamp) {
  return new Date(timestamp * 1000).toLocaleString([], {
    dateStyle: "medium", timeStyle: "short"
  });
}

async function loadFiles() {
  try {
    const files = await api("/api/files");
    document.getElementById("totalFiles").textContent = files.length;
    document.getElementById("totalSize").textContent =
      formatSize(files.reduce((sum, file) => sum + file.size, 0));

    if (!files.length) {
      fileList.innerHTML = `<div class="empty-state"><div class="empty-icon">▤</div><strong>No files yet</strong><p>Create your first file to see it listed here.</p></div>`;
      return;
    }

    fileList.innerHTML = files.map(file => `
      <div class="file-row">
        <div class="file-name"><span class="file-icon">▤</span><span>${escapeHtml(file.name)}</span></div>
        <span class="file-size">${formatSize(file.size)}</span>
        <span class="file-date">${formatDate(file.modified)}</span>
        <div class="row-actions">
          <button class="action-btn" data-action="read" data-name="${escapeAttr(file.name)}">Read</button>
          <button class="action-btn" data-action="append" data-name="${escapeAttr(file.name)}">Append</button>
          <button class="action-btn" data-action="overwrite" data-name="${escapeAttr(file.name)}">Overwrite</button>
          <button class="action-btn" data-action="rename" data-name="${escapeAttr(file.name)}">Rename</button>
          <button class="action-btn delete" data-action="delete" data-name="${escapeAttr(file.name)}">Delete</button>
        </div>
      </div>`).join("");
  } catch (error) {
    showToast(error.message, true);
  }
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}
function escapeAttr(value) { return escapeHtml(value); }

function openModal(mode, filename = "", content = "") {
  currentMode = mode;
  currentFilename = filename;
  nameInput.value = mode === "create" ? "" : filename;
  contentInput.value = content;
  nameInput.readOnly = mode === "append" || mode === "overwrite";
  contentInput.hidden = mode === "rename";
  contentLabel.hidden = mode === "rename";
  const settings = {
    create: ["NEW FILE", "Create a file", "Choose a filename and write its initial content.", "Create file"],
    append: ["APPEND CONTENT", "Add to file", `Add content to ${filename}.`, "Append content"],
    overwrite: ["OVERWRITE FILE", "Replace file content", `This replaces the current content of ${filename}.`, "Overwrite file"],
    rename: ["RENAME FILE", "Rename your file", "Enter a new filename, including its extension.", "Rename file"]
  }[mode];
  [modalKicker.textContent, modalTitle.textContent, modalDescription.textContent, saveBtn.textContent] = settings;
  modal.classList.remove("hidden");
  if (mode === "create" || mode === "rename") nameInput.focus();
  else contentInput.focus();
}

function closeModal() { modal.classList.add("hidden"); form.reset(); }

document.getElementById("newFileBtn").addEventListener("click", () => openModal("create"));
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelBtn").addEventListener("click", closeModal);
document.getElementById("refreshBtn").addEventListener("click", loadFiles);
document.getElementById("allFilesNav").addEventListener("click", loadFiles);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });

form.addEventListener("submit", async event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const content = contentInput.value;
  try {
    if (currentMode === "create") {
      await api("/api/files", { method: "POST", body: JSON.stringify({ name, content }) });
    } else if (currentMode === "append" || currentMode === "overwrite") {
      await api(`/api/files/${encodeURIComponent(currentFilename)}`, {
        method: "PUT",
        body: JSON.stringify({ mode: currentMode, content })
      });
    } else if (currentMode === "rename") {
      await api(`/api/files/${encodeURIComponent(currentFilename)}`, {
        method: "PATCH",
        body: JSON.stringify({ new_name: name })
      });
    }
    closeModal();
    showToast("Operation completed successfully.");
    await loadFiles();
  } catch (error) {
    showToast(error.message, true);
  }
});

fileList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  const filename = button.dataset.name;

  try {
    if (action === "read") {
      const result = await api(`/api/files/${encodeURIComponent(filename)}`);
      openModal("overwrite", filename, result.content);
      modalTitle.textContent = "File content";
      modalKicker.textContent = "READ FILE";
      modalDescription.textContent = `Viewing ${filename}. Close this window when finished.`;
      contentInput.readOnly = true;
      saveBtn.hidden = true;
      nameInput.parentElement.querySelector("label").hidden = true;
      nameInput.hidden = true;
    } else if (action === "delete") {
      if (!confirm(`Delete "${filename}"? This cannot be undone.`)) return;
      await api(`/api/files/${encodeURIComponent(filename)}`, { method: "DELETE" });
      showToast("File deleted successfully.");
      await loadFiles();
    } else {
      openModal(action, filename);
    }
  } catch (error) {
    showToast(error.message, true);
  }
});

const originalClose = closeModal;
function resetReadModal() {
  contentInput.readOnly = false;
  saveBtn.hidden = false;
  nameInput.hidden = false;
  nameInput.parentElement.querySelector("label").hidden = false;
}
document.getElementById("closeModal").addEventListener("click", resetReadModal);
document.getElementById("cancelBtn").addEventListener("click", resetReadModal);
modal.addEventListener("click", event => { if (event.target === modal) resetReadModal(); });

loadFiles();
