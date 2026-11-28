const covers = document.querySelectorAll('[data-pdf-cover]');
let pdfModule;

async function showCover(container) {
  try {
    pdfModule ??= import('https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/pdf.mjs');
    const { getDocument, GlobalWorkerOptions } = await pdfModule;
    GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/pdf.worker.mjs';
    const [left, top, width, height] = container.dataset.pdfCover.split(' ').map(Number);
    const task = getDocument({ url: container.dataset.pdf, stopAtErrors: true, isEvalSupported: false });
    try {
      const pdf = await task.promise;
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 900 / page.getViewport({ scale: 1 }).width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * viewport.width);
      canvas.height = Math.round(height * viewport.height);
      await page.render({
        canvas,
        viewport,
        transform: [1, 0, 0, 1, -left * viewport.width, -top * viewport.height],
      }).promise;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', container.dataset.coverLabel);
      container.replaceChildren(canvas);
    } finally {
      await task.destroy();
    }
  } catch (error) {
    console.warn('프로젝트 표지를 불러오지 못했습니다.', error);
  }
}

const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    void showCover(target);
  }
}, { rootMargin: '250px 0px' });
covers.forEach(cover => observer.observe(cover));
