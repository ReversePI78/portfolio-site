const covers = document.querySelectorAll('.project-media[data-pdf]');
let pdfModule;

async function findCoverBounds(page, viewport, { OPS, Util }) {
  const { fnArray, argsArray } = await page.getOperatorList();
  const stack = [];
  let transform = viewport.transform;
  let cover = null;
  let largestArea = 0;

  for (let i = 0; i < fnArray.length; i++) {
    switch (fnArray[i]) {
      case OPS.save:
        stack.push(transform);
        break;
      case OPS.paintFormXObjectBegin:
        stack.push(transform);
        if (argsArray[i][0]) transform = Util.transform(transform, argsArray[i][0]);
        break;
      case OPS.paintFormXObjectEnd:
      case OPS.restore:
        transform = stack.pop() ?? viewport.transform;
        break;
      case OPS.transform:
        transform = Util.transform(transform, argsArray[i]);
        break;
      case OPS.paintImageXObject:
      case OPS.paintInlineImageXObject: {
        // PDF의 이미지 그리기 명령은 단위 사각형에 현재 변환을 적용합니다.
        const [a, b, c, d, x, y] = transform;
        const left = Math.max(0, Math.min(x, x + a, x + c, x + a + c));
        const top = Math.max(0, Math.min(y, y + b, y + d, y + b + d));
        const right = Math.min(viewport.width, Math.max(x, x + a, x + c, x + a + c));
        const bottom = Math.min(viewport.height, Math.max(y, y + b, y + d, y + b + d));
        if (right <= left || bottom <= top) break;
        const area = (right - left) * (bottom - top);
        if (area > largestArea) {
          largestArea = area;
          cover = { left, top, right, bottom };
        }
        break;
      }
    }
  }
  return cover;
}

async function showCover(container) {
  try {
    pdfModule ??= import('https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/pdf.mjs');
    const pdfjs = await pdfModule;
    const { getDocument, GlobalWorkerOptions } = pdfjs;
    GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/pdf.worker.mjs';
    const task = getDocument({ url: container.dataset.pdf, stopAtErrors: true, isEvalSupported: false });
    try {
      const pdf = await task.promise;
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 900 / page.getViewport({ scale: 1 }).width });
      const bounds = await findCoverBounds(page, viewport, pdfjs);
      if (!bounds) return;

      // 이미지 경계에서 한 픽셀 더 들어가 용지색이 섞이는 가장자리를 제외합니다.
      const left = Math.ceil(bounds.left) + 1;
      const top = Math.ceil(bounds.top) + 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(bounds.right) - left - 1;
      canvas.height = Math.floor(bounds.bottom) - top - 1;
      if (canvas.width < 1 || canvas.height < 1) return;
      await page.render({ canvas, viewport, transform: [1, 0, 0, 1, -left, -top] }).promise;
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
