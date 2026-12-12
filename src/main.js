import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "./style.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const elements = {
  fileInput: document.querySelector("#file-input"),
  openButton: document.querySelector("#open-button"),
  emptyOpenButton: document.querySelector("#empty-open-button"),
  fileName: document.querySelector("#file-name"),
  previousButton: document.querySelector("#previous-button"),
  nextButton: document.querySelector("#next-button"),
  pageInput: document.querySelector("#page-input"),
  pageCount: document.querySelector("#page-count"),
  zoomOutButton: document.querySelector("#zoom-out-button"),
  zoomInButton: document.querySelector("#zoom-in-button"),
  zoomLabel: document.querySelector("#zoom-label"),
  emptyState: document.querySelector("#empty-state"),
  loadingState: document.querySelector("#loading-state"),
  errorState: document.querySelector("#error-state"),
  pageStage: document.querySelector("#page-stage"),
  canvas: document.querySelector("#pdf-canvas"),
  viewer: document.querySelector("#viewer"),
  installButton: document.querySelector("#install-button")
};

const state = {
  document: null,
  pageNumber: 1,
  zoom: 1,
  renderTask: null,
  renderSequence: 0,
  resizeTimer: null
};

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

elements.openButton.addEventListener("click", openFilePicker);
elements.emptyOpenButton.addEventListener("click", openFilePicker);
elements.fileInput.addEventListener("change", handleFileSelection);
elements.previousButton.addEventListener("click", () => changePage(-1));
elements.nextButton.addEventListener("click", () => changePage(1));
elements.zoomOutButton.addEventListener("click", () => changeZoom(-ZOOM_STEP));
elements.zoomInButton.addEventListener("click", () => changeZoom(ZOOM_STEP));
elements.pageInput.addEventListener("change", handlePageInput);
window.addEventListener("resize", handleResize);

function openFilePicker() {
  elements.fileInput.click();
}

async function handleFileSelection() {
  const [file] = elements.fileInput.files ?? [];
  if (!file) return;

  elements.fileName.textContent = file.name;
  showState("loading");
  setControlsEnabled(false);

  try {
    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjsLib.getDocument({ data });
    const pdf = await loadingTask.promise;
    state.document = pdf;
    state.pageNumber = 1;
    state.zoom = 1;
    elements.pageInput.value = "1";
    elements.pageCount.textContent = String(pdf.numPages);
    setControlsEnabled(true);
    updateControls();
    await renderPage();
  } catch (error) {
    state.document = null;
    elements.fileName.textContent = "ファイルを開けませんでした";
    showError(error instanceof Error ? error.message : "PDFを読み込めませんでした。");
    setControlsEnabled(false);
  } finally {
    elements.fileInput.value = "";
  }
}

async function renderPage() {
  if (!state.document) return;

  const sequence = ++state.renderSequence;
  if (state.renderTask) {
    state.renderTask.cancel();
    state.renderTask = null;
  }

  try {
    const page = await state.document.getPage(state.pageNumber);
    if (sequence !== state.renderSequence) return;

    const naturalViewport = page.getViewport({ scale: 1 });
    const availableWidth = Math.max(200, elements.viewer.clientWidth - 48);
    const fitScale = Math.min(1, availableWidth / naturalViewport.width);
    const viewport = page.getViewport({ scale: fitScale * state.zoom });
    const outputScale = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = elements.canvas;
    const context = canvas.getContext("2d", { alpha: false });

    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    const renderTask = page.render({
      canvasContext: context,
      viewport,
      transform: outputScale === 1 ? null : [outputScale, 0, 0, outputScale, 0, 0],
      background: "#ffffff"
    });
    state.renderTask = renderTask;
    showState("page");
    await renderTask.promise;
    if (sequence === state.renderSequence) state.renderTask = null;
  } catch (error) {
    if (error?.name === "RenderingCancelledException") return;
    if (sequence === state.renderSequence) {
      showError(error instanceof Error ? error.message : "ページを表示できませんでした。");
    }
  }
}

function changePage(direction) {
  if (!state.document) return;
  const nextPage = state.pageNumber + direction;
  if (nextPage < 1 || nextPage > state.document.numPages) return;
  state.pageNumber = nextPage;
  elements.pageInput.value = String(nextPage);
  updateControls();
  void renderPage();
}

function handlePageInput() {
  if (!state.document) return;
  const requestedPage = Number.parseInt(elements.pageInput.value, 10);
  if (!Number.isInteger(requestedPage)) {
    elements.pageInput.value = String(state.pageNumber);
    return;
  }
  state.pageNumber = Math.min(state.document.numPages, Math.max(1, requestedPage));
  elements.pageInput.value = String(state.pageNumber);
  updateControls();
  void renderPage();
}

function changeZoom(amount) {
  if (!state.document) return;
  state.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, state.zoom + amount));
  updateControls();
  void renderPage();
}

function updateControls() {
  const hasDocument = Boolean(state.document);
  elements.previousButton.disabled = !hasDocument || state.pageNumber <= 1;
  elements.nextButton.disabled = !hasDocument || state.pageNumber >= state.document.numPages;
  elements.pageInput.disabled = !hasDocument;
  elements.pageInput.max = hasDocument ? String(state.document.numPages) : "1";
  elements.zoomOutButton.disabled = !hasDocument || state.zoom <= MIN_ZOOM;
  elements.zoomInButton.disabled = !hasDocument || state.zoom >= MAX_ZOOM;
  elements.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
}

function setControlsEnabled(enabled) {
  elements.pageInput.disabled = !enabled;
  elements.zoomOutButton.disabled = !enabled;
  elements.zoomInButton.disabled = !enabled;
  elements.previousButton.disabled = !enabled;
  elements.nextButton.disabled = !enabled;
}

function handleResize() {
  if (!state.document) return;
  window.clearTimeout(state.resizeTimer);
  state.resizeTimer = window.setTimeout(() => void renderPage(), 120);
}

function showState(stateName) {
  elements.emptyState.hidden = stateName !== "empty";
  elements.loadingState.hidden = stateName !== "loading";
  elements.errorState.hidden = stateName !== "error";
  elements.pageStage.hidden = stateName !== "page";
  if (stateName !== "error") elements.errorState.textContent = "";
}

function showError(message) {
  showState("error");
  elements.errorState.textContent =
    `このPDFを開けませんでした。ファイルが破損していないか確認してください。 (${message})`;
}

let installPrompt;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  elements.installButton.hidden = false;
});

elements.installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  elements.installButton.hidden = true;
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  elements.installButton.hidden = true;
});
