"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

function subscribeToOrigin() {
  return () => {};
}

function getBrowserOrigin() {
  return window.location.origin;
}

function getServerOrigin() {
  return "";
}

export default function QrCodesPage() {
  const origin = useSyncExternalStore(subscribeToOrigin, getBrowserOrigin, getServerOrigin);
  const [downloadMessage, setDownloadMessage] = useState("");

  function downloadSvg() {
    const svg = document.querySelector<SVGElement>("[data-menu-qr] svg");
    if (!svg) {
      setDownloadMessage("Le QR code n’est pas encore prêt. Réessayez dans un instant.");
      return;
    }

    let url: string | null = null;
    try {
      const svgCopy = svg.cloneNode(true) as SVGElement;
      svgCopy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      const source = new XMLSerializer().serializeToString(svgCopy);
      const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "MONICA-RESTO-Menu.svg";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setDownloadMessage("Téléchargement de l’image du QR code lancé.");
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Erreur inconnue";
      setDownloadMessage(`Téléchargement impossible : ${reason}`);
    } finally {
      const objectUrl = url;
      if (objectUrl) window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    }
  }

  return (
    <div className="qr-page">
      <header className="qr-header">
        <Link href="/admin/dashboard" className="back-link"><ArrowLeft size={16} /> Tableau de bord</Link>
        <div><p>Un QR code commun à toutes les tables</p><h1>Menu digital</h1></div>
        <div className="qr-actions">
          <button type="button" onClick={downloadSvg} disabled={!origin}><Download size={16} /> Télécharger</button>
          <button type="button" onClick={() => window.print()}><Printer size={16} /> Imprimer</button>
        </div>
      </header>

      <main className="qr-single">
        <article className="qr-card" data-menu-qr>
          <strong className="qr-brand">MONICA RESTO</strong>
          <small>Le goût du plaisir</small>
          {origin ? (
            <QRCodeSVG value={`${origin}/menu`} size={512} level="H" includeMargin title="QR code du menu MONICA RESTO" />
          ) : (
            <p role="status">Préparation du QR code...</p>
          )}
          <h2>Scannez pour découvrir notre menu</h2>
          <p>Ce même code peut être imprimé pour toutes les tables.</p>
          <button type="button" className="qr-download" onClick={downloadSvg} disabled={!origin} aria-label="Télécharger le QR code du menu">
            <Download size={14} /> Télécharger le QR code
          </button>
          {downloadMessage && <p className="qr-download-status" role="status">{downloadMessage}</p>}
        </article>
      </main>
    </div>
  );
}
