(() => {
  const $ = (id) => document.getElementById(id);
  const PDFLib = window.PDFLib;
  const state = { tool: "merge", files: [] };
  const config = {
    merge: { title: "Merge PDF", description: "Combine multiple PDFs into one organized document.", icon: "⇄", accept: ".pdf,application/pdf", multiple: true, action: "Merge PDFs" },
    split: { title: "Split PDF", description: "Extract selected pages into a new PDF file.", icon: "⤢", accept: ".pdf,application/pdf", multiple: false, action: "Extract pages" },
    rotate: { title: "Rotate PDF", description: "Correct page orientation and save a new document.", icon: "↻", accept: ".pdf,application/pdf", multiple: false, action: "Rotate PDF" },
    images: { title: "Images to PDF", description: "Convert JPG and PNG images into a single PDF.", icon: "▧", accept: "image/jpeg,image/png,.jpg,.jpeg,.png", multiple: true, action: "Create PDF" }
  };

  const home = $("hero"), toolsSection = $("toolsSection"), workspace = $("workspace");
  const input = $("fileInput"), drop = $("dropZone");
  const formatSize = n => n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`;

  function showHome() {
    home.classList.remove("hidden"); toolsSection.classList.remove("hidden"); workspace.classList.add("hidden");
    $("crumbCurrent").textContent = "All tools";
    document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.view === "home"));
  }
  function openTool(tool) {
    state.tool = tool; state.files = [];
    const c = config[tool];
    home.classList.add("hidden"); toolsSection.classList.add("hidden"); workspace.classList.remove("hidden");
    $("crumbCurrent").textContent = c.title; $("activeTitle").textContent = c.title; $("activeDescription").textContent = c.description;
    $("activeIcon").textContent = c.icon; $("activeIcon").className = `tool-icon ${tool === "split" ? "blue" : tool === "rotate" ? "orange" : tool === "images" ? "green" : "purple"}`;
    input.accept = c.accept; input.multiple = c.multiple;
    $("processBtn").innerHTML = `${c.action} <span>→</span>`;
    $("pageRangeLabel").classList.toggle("hidden", tool !== "split");
    $("rotationLabel").classList.toggle("hidden", tool !== "rotate");
    $("optionNote").textContent = tool === "merge" ? "Files will be combined in the order shown above. Use the arrows to arrange them." : tool === "split" ? "Enter page numbers or ranges. Example: 1-3, 5, 8-10." : tool === "rotate" ? "All pages in the selected PDF will be rotated." : "Images will be added in the order shown above.";
    $("pageRange").value = ""; $("rotation").value = "90";
    clearMessage(); renderFiles(); updatePanels();
    document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.tool === tool));
    $("sidebar").classList.remove("open");
  }
  function updatePanels() {
    const has = state.files.length > 0;
    $("dropZone").classList.toggle("hidden", has);
    $("fileArea").classList.toggle("hidden", !has);
    $("options").classList.toggle("hidden", !has || state.tool === "merge" || state.tool === "images");
    $("actionRow").classList.toggle("hidden", !has);
    $("fileCount").textContent = `(${state.files.length})`;
  }
  function clearMessage() { $("message").className = "message hidden"; $("message").textContent = ""; $("progress").classList.add("hidden"); }
  function message(text, type) { $("message").textContent = text; $("message").className = `message ${type}`; }
  function addFiles(files) {
    const accepted = [...files].filter(f => state.tool === "images" ? /^image\/(jpeg|png)$/.test(f.type) : f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (!accepted.length) { message(state.tool === "images" ? "Choose JPG or PNG image files." : "Choose valid PDF files.", "error"); return; }
    const limit = state.tool === "merge" || state.tool === "images" ? 20 : 1;
    const existing = state.files.length;
    state.files.push(...accepted.slice(0, Math.max(0, limit - existing)));
    if (state.files.length === 0) message("No supported files were added.", "error");
    if (accepted.length > limit - existing) message(`The limit is ${limit} file${limit > 1 ? "s" : ""} for this tool.`, "error");
    clearMessage(); renderFiles(); updatePanels();
  }
  function renderFiles() {
    $("fileList").innerHTML = "";
    state.files.forEach((file, index) => {
      const item = document.createElement("div"); item.className = "file-item";
      const symbol = document.createElement("div"); symbol.className = "file-symbol"; symbol.textContent = state.tool === "images" ? "IMG" : "PDF";
      const info = document.createElement("div"); info.className = "file-info";
      const name = document.createElement("b"); name.textContent = file.name;
      const size = document.createElement("small"); size.textContent = formatSize(file.size);
      info.append(name, size);
      const controls = document.createElement("div");
      if (state.tool === "merge" || state.tool === "images") {
        if (index > 0) { const up = document.createElement("button"); up.textContent = "↑"; up.title = "Move up"; up.onclick = () => move(index, -1); controls.append(up); }
        if (index < state.files.length - 1) { const down = document.createElement("button"); down.textContent = "↓"; down.title = "Move down"; down.onclick = () => move(index, 1); controls.append(down); }
      }
      const remove = document.createElement("button"); remove.textContent = "×"; remove.title = "Remove file"; remove.onclick = () => { state.files.splice(index, 1); renderFiles(); updatePanels(); };
      controls.append(remove); item.append(symbol, info, controls); $("fileList").append(item);
    });
    $("fileCount").textContent = `(${state.files.length})`;
  }
  function move(index, direction) { const target = index + direction; [state.files[index], state.files[target]] = [state.files[target], state.files[index]]; renderFiles(); }
  function download(bytes, name, type = "application/pdf") {
    const blob = new Blob([bytes], { type }); const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function parsePages(spec, total) {
    if (!spec.trim()) throw new Error("Enter the page numbers or ranges you want to extract.");
    const pages = new Set();
    for (const part of spec.split(",")) {
      const p = part.trim(); if (!p) continue;
      const match = p.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      if (!match) throw new Error(`Invalid page range: "${p}". Use formats like 2 or 2-5.`);
      const start = Number(match[1]), end = Number(match[2] || match[1]);
      if (start < 1 || end < start || end > total) throw new Error(`Page range "${p}" is outside this PDF. It has ${total} pages.`);
      for (let n = start; n <= end; n++) pages.add(n - 1);
    }
    return [...pages].sort((a, b) => a - b);
  }
  async function processFiles() {
    clearMessage();
    if (!PDFLib) { message("PDF engine did not load. Check your internet connection and reload.", "error"); return; }
    if (!state.files.length) { message("Add a file first.", "error"); return; }
    const btn = $("processBtn"); btn.disabled = true; btn.textContent = "Working…";
    $("progress").classList.remove("hidden"); $("progressFill").style.width = "25%"; $("progressText").textContent = "Reading your files…";
    try {
      let output;
      if (state.tool === "merge") {
        const merged = await PDFLib.PDFDocument.create();
        for (let i = 0; i < state.files.length; i++) {
          const bytes = await state.files[i].arrayBuffer(); const pdf = await PDFLib.PDFDocument.load(bytes);
          const pages = await merged.copyPages(pdf, pdf.getPageIndices()); pages.forEach(page => merged.addPage(page));
          $("progressFill").style.width = `${30 + ((i + 1) / state.files.length) * 55}%`;
        }
        output = await merged.save(); download(output, "iare-merged.pdf");
      } else if (state.tool === "split") {
        const source = await PDFLib.PDFDocument.load(await state.files[0].arrayBuffer());
        const indices = parsePages($("pageRange").value, source.getPageCount());
        const result = await PDFLib.PDFDocument.create(); const pages = await result.copyPages(source, indices);
        pages.forEach(p => result.addPage(p)); output = await result.save(); download(output, "iare-extracted-pages.pdf");
      } else if (state.tool === "rotate") {
        const pdf = await PDFLib.PDFDocument.load(await state.files[0].arrayBuffer());
        const degrees = Number($("rotation").value);
        pdf.getPages().forEach(page => page.setRotation(PDFLib.degrees((page.getRotation().angle + degrees) % 360)));
        output = await pdf.save(); download(output, "iare-rotated.pdf");
      } else {
        const pdf = await PDFLib.PDFDocument.create();
        for (let i = 0; i < state.files.length; i++) {
          const file = state.files[i], bytes = await file.arrayBuffer();
          const image = file.type === "image/png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
          const page = pdf.addPage([image.width, image.height]);
          page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
          $("progressFill").style.width = `${30 + ((i + 1) / state.files.length) * 55}%`;
        }
        output = await pdf.save(); download(output, "iare-images.pdf");
      }
      $("progressFill").style.width = "100%"; $("progressText").textContent = "Complete";
      message("Your PDF is ready. The download should begin automatically.", "success");
    } catch (err) {
      message(err && err.message ? err.message : "Could not process this file. It may be password-protected or damaged.", "error");
    } finally {
      btn.disabled = false; btn.innerHTML = `${config[state.tool].action} <span>→</span>`;
      setTimeout(() => $("progress").classList.add("hidden"), 1600);
    }
  }

  document.querySelectorAll("[data-tool]").forEach(el => el.addEventListener("click", () => openTool(el.dataset.tool)));
  document.querySelectorAll("[data-view='home']").forEach(el => el.addEventListener("click", showHome));
  $("backBtn").addEventListener("click", showHome);
  $("heroUpload").addEventListener("click", () => openTool("merge"));
  $("browseBtn").addEventListener("click", () => input.click());
  $("addMore").addEventListener("click", () => input.click());
  $("clearFiles").addEventListener("click", () => { state.files = []; renderFiles(); updatePanels(); clearMessage(); });
  $("processBtn").addEventListener("click", processFiles);
  input.addEventListener("change", e => { addFiles(e.target.files); input.value = ""; });
  drop.addEventListener("dragover", e => { e.preventDefault(); drop.classList.add("dragover"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("dragover"));
  drop.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("dragover"); addFiles(e.dataTransfer.files); });
  $("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  document.addEventListener("click", e => { if (window.innerWidth <= 760 && !$("sidebar").contains(e.target) && !$("menuBtn").contains(e.target)) $("sidebar").classList.remove("open"); });
})();