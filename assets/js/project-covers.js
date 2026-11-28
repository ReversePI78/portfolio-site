const covers = document.querySelectorAll('[data-pdf-cover]');
let pdfModule;

function trimPaperMargins(canvas) {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
  const isPaper = (x, y) => {
    const i = (y * width + x) * 4;
    return data[i + 3] === 0 || Math.min(data[i], data[i + 1], data[i + 2]) >= 242;
  };
  const blankLine = (length, isBlank) => {
    let ink = 0;
    for (let i = 0; i < length; i++) {
      if (!isBlank(i) && ++ink > length * 0.03) return false;
    }
    return true;
  };
  let left = 0, top = 0, right = width, bottom = height;
  while (top < bottom && blankLine(width, x => isPaper(x, top))) top++;
  while (bottom > top && blankLine(width, x => isPaper(x, bottom - 1))) bottom--;
  while (left < right && blankLine(bottom - top, y => isPaper(left, top + y))) left++;
  while (right > left && blankLine(bottom - top, y => isPaper(right - 1, top + y))) right--;
  if (right <= left || bottom <= top || (left === 0 && top === 0 && right === width && bottom === height)) return canvas;

  const cover = document.createElement('canvas');
  cover.width = right - left;
  cover.height = bottom - top;
  cover.getContext('2d').drawImage(canvas, left, top, cover.width, cover.height, 0, 0, cover.width, cover.height);
  return cover;
}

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
      const cover = trimPaperMargins(canvas);
      cover.setAttribute('role', 'img');
      cover.setAttribute('aria-label', container.dataset.coverLabel);
      container.replaceChildren(cover);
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
