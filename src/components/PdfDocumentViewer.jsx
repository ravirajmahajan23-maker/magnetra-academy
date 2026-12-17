
import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const WATERMARK = 'MAGNETRA ENGINEERING ACADEMY WORKSPACE';

export default function PdfDocumentViewer({ url, title }) {
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;
    const renderTasks = [];

    async function renderDocument() {
      setLoading(true);
      setError('');

      try {
        loadingTask = pdfjsLib.getDocument({ url });
        const pdf = await loadingTask.promise;

        if (cancelled) return;

        const container = containerRef.current;
        if (!container) return;

        container.replaceChildren();

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
          if (cancelled) break;

          const page = await pdf.getPage(pageNumber);
          const viewport = page.getViewport({ scale: 1.4 });
          const outputScale = Math.min(
            window.devicePixelRatio || 1,
            2
          );

          const pageWrapper = document.createElement('div');
          pageWrapper.className = 'mag-pdf-page';

          const canvas = document.createElement('canvas');
          canvas.className = 'mag-pdf-canvas';

          canvas.width = Math.floor(viewport.width * outputScale);
          canvas.height = Math.floor(viewport.height * outputScale);
          canvas.style.width = `${viewport.width}px`;
          canvas.style.height = `${viewport.height}px`;

          const context = canvas.getContext('2d');

          const watermark = document.createElement('div');
          watermark.className = 'mag-pdf-page-watermark';
          watermark.textContent = WATERMARK;
          watermark.setAttribute('aria-hidden', 'true');

          pageWrapper.appendChild(canvas);
          pageWrapper.appendChild(watermark);
          container.appendChild(pageWrapper);

          const renderTask = page.render({
            canvasContext: context,
            viewport,
            transform: outputScale !== 1
              ? [outputScale, 0, 0, outputScale, 0, 0]
              : null
          });

          renderTasks.push(renderTask);
          await renderTask.promise;
        }

        if (!cancelled) setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to display this PDF.');
          setLoading(false);
        }
      }
    }

    renderDocument();

    return () => {
      cancelled = true;
      renderTasks.forEach((task) => task.cancel());

      if (loadingTask) {
        loadingTask.destroy();
      }

      containerRef.current?.replaceChildren();
    };
  }, [url]);

  return (
    <div className="mag-pdf-viewer">
      {loading && (
        <div className="mag-notes-empty">
          Preparing PDF pages...
        </div>
      )}

      {error && (
        <div className="mag-notes-status">
          Could not display PDF: {error}
        </div>
      )}

      <div
        ref={containerRef}
        className="mag-pdf-pages"
        onContextMenu={(event) => event.preventDefault()}
      />
    </div>
  );
}
