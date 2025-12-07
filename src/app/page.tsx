"use client";

import { PDFDocument } from "pdf-lib";
import { ChangeEvent, useState } from "react";
import styles from "./page.module.css";

export default function Home() {
  const [files, setFiles] = useState<File[]>([]);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setDownloadUrl(null);

    const fileList = e.target.files;
    if (!fileList) {
      setFiles([]);
      return;
    }

    const selectedFiles = Array.from(fileList).filter(
      (file) => file.type === "application/pdf"
    );

    setFiles((prev) => [...prev, ...selectedFiles]);
  };

  const moveFile = (index: number, direction: "up" | "down") => {
    setFiles((prev) => {
      const newFiles = [...prev];
      const targetIndex = direction === "up" ? index - 1 : index + 1;

      if (targetIndex < 0 || targetIndex >= newFiles.length) return prev;

      const tmp = newFiles[targetIndex];
      newFiles[targetIndex] = newFiles[index];
      newFiles[index] = tmp;

      return newFiles;
    });
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMerge = async () => {
    try {
      setError(null);
      setMerging(true);
      setDownloadUrl(null);

      if (files.length === 0) {
        setError("Please first select one or multiple PDF files.");
        return;
      }

      const mergedPdf = await PDFDocument.create();

      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);

        const copiedPages = await mergedPdf.copyPages(
          pdf,
          pdf.getPageIndices()
        );

        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedBytes = await mergedPdf.save();

      const blob = new Blob([mergedBytes.buffer as ArrayBuffer], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);

      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }

      setDownloadUrl(url);
    } catch (err) {
      console.error(err);
      setError("An error occurred during merging.");
    } finally {
      setMerging(false);
    }
  };

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>PDF Manipulator</h1>
      <p>
        Select multiple PDF files, merge them and download the result as a new
        PDF file.
      </p>
      <label className="button">
        Select PDF files
        <input
          type="file"
          multiple
          accept="application/pdf"
          onChange={handleFileChange}
          className={styles.fileInput}
        />
      </label>

      {files.length > 0 && (
        <div>
          <div className={styles.allFiles}>
            {files.map((file, index) => (
              <div key={index} className={styles.selectedFile}>
                <span className={styles.fileName}>{file.name}</span>
                <div className={styles.actionButtons}>
                  <button
                    type="button"
                    onClick={() => moveFile(index, "up")}
                    disabled={index === 0}
                    title="Up"
                    className="button">
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFile(index, "down")}
                    disabled={index === files.length - 1}
                    title="Down"
                    className="button">
                    ▼
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    title="Delete"
                    className="button">
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <div>{error}</div>}

      <div className={styles.actionButtons}>
        {files.length > 0 && (
          <button
            onClick={handleMerge}
            disabled={merging || files.length === 0}
            className="button">
            {merging ? "Merging..." : "Merge PDFs"}
          </button>
        )}

        {downloadUrl && (
          <a
            href={downloadUrl}
            download="merged.pdf"
            className="button button-secondary">
            Download merged PDF
          </a>
        )}
      </div>
    </main>
  );
}
