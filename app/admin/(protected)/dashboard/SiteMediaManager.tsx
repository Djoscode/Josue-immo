"use client";

import Image from "next/image";
import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Trash2, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type HomepageSlide = {
  id: string;
  image_url: string;
  alt_text: string;
  sort_order: number;
  is_active: boolean;
};

function getStoragePath(imageUrl: string | null) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!projectUrl || !imageUrl) return null;
  const prefix = `${projectUrl}/storage/v1/object/public/site-assets/`;
  if (!imageUrl.startsWith(prefix)) return null;
  return decodeURIComponent(imageUrl.slice(prefix.length).split("?")[0]);
}

export default function SiteMediaManager() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [slides, setSlides] = useState<HomepageSlide[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [slideFile, setSlideFile] = useState<File | null>(null);
  const [slidePreview, setSlidePreview] = useState<string | null>(null);
  const [slideAlt, setSlideAlt] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);

  const loadMedia = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      setNotice({ message: "Supabase n’est pas configuré.", error: true });
      return;
    }
    setLoading(true);
    const [settingsResult, slidesResult] = await Promise.all([
      supabase.from("restaurant_settings").select("logo_url").eq("id", 1).maybeSingle(),
      supabase.from("homepage_slides").select("id,image_url,alt_text,sort_order,is_active").order("sort_order"),
    ]);
    const error = settingsResult.error ?? slidesResult.error;
    if (error) {
      setNotice({ message: `Chargement des médias impossible : ${error.message}`, error: true });
      setLoading(false);
      return;
    }
    setLogoUrl(settingsResult.data?.logo_url ?? null);
    setSlides(slidesResult.data ?? []);
    setNotice(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadMedia(), 0);
    return () => window.clearTimeout(timer);
  }, [loadMedia]);

  useEffect(() => () => {
    if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
  }, [logoPreview]);

  useEffect(() => () => {
    if (slidePreview?.startsWith("blob:")) URL.revokeObjectURL(slidePreview);
  }, [slidePreview]);

  function chooseFile(event: ChangeEvent<HTMLInputElement>, type: "logo" | "slide") {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES[file.type]) {
      setNotice({ message: "Format refusé. Choisissez une image JPG, PNG ou WebP.", error: true });
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setNotice({ message: "L’image dépasse la limite de 5 Mo.", error: true });
      event.target.value = "";
      return;
    }
    const preview = URL.createObjectURL(file);
    if (type === "logo") {
      setLogoFile(file);
      setLogoPreview(preview);
    } else {
      setSlideFile(file);
      setSlidePreview(preview);
    }
    setNotice(null);
  }

  function cancelSelection(type: "logo" | "slide") {
    if (type === "logo") {
      setLogoFile(null);
      setLogoPreview(null);
      const input = document.getElementById("site-logo-file");
      if (input instanceof HTMLInputElement) input.value = "";
    } else {
      setSlideFile(null);
      setSlidePreview(null);
      const input = document.getElementById("homepage-slide-file");
      if (input instanceof HTMLInputElement) input.value = "";
    }
    setNotice({ message: "Sélection annulée.", error: false });
  }

  async function saveLogo() {
    if (!supabase || !logoFile) return;
    setBusy("logo");
    const objectPath = `logo/${crypto.randomUUID()}.${ACCEPTED_IMAGE_TYPES[logoFile.type]}`;
    const { error: uploadError } = await supabase.storage
      .from("site-assets")
      .upload(objectPath, logoFile, { cacheControl: "3600", contentType: logoFile.type, upsert: false });
    if (uploadError) {
      setNotice({ message: `Envoi du logo impossible : ${uploadError.message}`, error: true });
      setBusy(null);
      return;
    }

    const { data: publicUrl } = supabase.storage.from("site-assets").getPublicUrl(objectPath);
    const { error: saveError } = await supabase
      .from("restaurant_settings")
      .update({ logo_url: publicUrl.publicUrl })
      .eq("id", 1);
    if (saveError) {
      const { error: cleanupError } = await supabase.storage.from("site-assets").remove([objectPath]);
      setNotice({
        message: `Le logo n’a pas été associé aux paramètres : ${saveError.message}${cleanupError ? ` Le fichier envoyé n’a pas pu être supprimé : ${cleanupError.message}` : ""}`,
        error: true,
      });
      setBusy(null);
      return;
    }

    const oldPath = getStoragePath(logoUrl);
    setLogoUrl(publicUrl.publicUrl);
    setLogoFile(null);
    setLogoPreview(null);
    window.dispatchEvent(new CustomEvent("monica-resto-logo-updated", { detail: publicUrl.publicUrl }));
    let message = "Logo enregistré et publié.";
    let error = false;
    if (oldPath && oldPath !== objectPath) {
      const { error: removeError } = await supabase.storage.from("site-assets").remove([oldPath]);
      if (removeError) {
        message = `Logo publié, mais l’ancien fichier n’a pas pu être supprimé : ${removeError.message}`;
        error = true;
      }
    }
    setNotice({ message, error });
    setBusy(null);
  }

  async function removeLogo() {
    if (!supabase || !logoUrl) return;
    setBusy("logo");
    const { error } = await supabase.from("restaurant_settings").update({ logo_url: null }).eq("id", 1);
    if (error) {
      setNotice({ message: `Suppression du logo impossible : ${error.message}`, error: true });
      setBusy(null);
      return;
    }
    const oldPath = getStoragePath(logoUrl);
    setLogoUrl(null);
    window.dispatchEvent(new CustomEvent("monica-resto-logo-updated", { detail: null }));
    if (oldPath) {
      const { error: removeError } = await supabase.storage.from("site-assets").remove([oldPath]);
      if (removeError) {
        setNotice({ message: `Logo retiré du site, mais le fichier n’a pas pu être supprimé : ${removeError.message}`, error: true });
        setBusy(null);
        return;
      }
    }
    setNotice({ message: "Logo supprimé. Le monogramme M est rétabli.", error: false });
    setBusy(null);
  }

  async function addSlide() {
    if (!supabase || !slideFile) return;
    setBusy("slide");
    const objectPath = `slides/${crypto.randomUUID()}.${ACCEPTED_IMAGE_TYPES[slideFile.type]}`;
    const { error: uploadError } = await supabase.storage
      .from("site-assets")
      .upload(objectPath, slideFile, { cacheControl: "3600", contentType: slideFile.type, upsert: false });
    if (uploadError) {
      setNotice({ message: `Envoi de la photo impossible : ${uploadError.message}`, error: true });
      setBusy(null);
      return;
    }

    const { data: publicUrl } = supabase.storage.from("site-assets").getPublicUrl(objectPath);
    const nextOrder = Math.max(0, ...slides.map((slide) => slide.sort_order)) + 10;
    const { data, error: insertError } = await supabase
      .from("homepage_slides")
      .insert({ image_url: publicUrl.publicUrl, alt_text: slideAlt.trim() || "Photo de MONICA RESTO", sort_order: nextOrder, is_active: true })
      .select("id,image_url,alt_text,sort_order,is_active")
      .single();
    if (insertError) {
      const { error: cleanupError } = await supabase.storage.from("site-assets").remove([objectPath]);
      setNotice({
        message: `La photo n’a pas été ajoutée au diaporama : ${insertError.message}${cleanupError ? ` Le fichier envoyé n’a pas pu être supprimé : ${cleanupError.message}` : ""}`,
        error: true,
      });
      setBusy(null);
      return;
    }

    setSlides((current) => [...current, data]);
    setSlideFile(null);
    setSlidePreview(null);
    setSlideAlt("");
    setNotice({ message: "Photo ajoutée au diaporama d’accueil.", error: false });
    setBusy(null);
  }

  async function setSlideActive(slide: HomepageSlide) {
    if (!supabase) return;
    setBusy(slide.id);
    const nextActive = !slide.is_active;
    const { error } = await supabase.from("homepage_slides").update({ is_active: nextActive }).eq("id", slide.id);
    if (error) {
      setNotice({ message: `Mise à jour impossible : ${error.message}`, error: true });
    } else {
      setSlides((current) => current.map((item) => item.id === slide.id ? { ...item, is_active: nextActive } : item));
      setNotice({ message: nextActive ? "Photo activée dans le diaporama." : "Photo masquée du diaporama.", error: false });
    }
    setBusy(null);
  }

  async function moveSlide(slideId: string, direction: -1 | 1) {
    if (!supabase) return;
    const client = supabase;
    const ordered = [...slides].sort((a, b) => a.sort_order - b.sort_order);
    const index = ordered.findIndex((slide) => slide.id === slideId);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= ordered.length) return;
    [ordered[index], ordered[targetIndex]] = [ordered[targetIndex], ordered[index]];
    setBusy(slideId);
    const results = await Promise.all(ordered.map((slide, position) =>
      client.from("homepage_slides").update({ sort_order: (position + 1) * 10 }).eq("id", slide.id),
    ));
    const failed = results.find((result) => result.error);
    if (failed?.error) {
      setNotice({ message: `Réorganisation impossible : ${failed.error.message}`, error: true });
      await loadMedia();
    } else {
      setSlides(ordered.map((slide, position) => ({ ...slide, sort_order: (position + 1) * 10 })));
      setNotice({ message: "Ordre des photos enregistré.", error: false });
    }
    setBusy(null);
  }

  async function deleteSlide(slide: HomepageSlide) {
    if (!supabase) return;
    setBusy(slide.id);
    const { error } = await supabase.from("homepage_slides").delete().eq("id", slide.id);
    if (error) {
      setNotice({ message: `Suppression impossible : ${error.message}`, error: true });
      setBusy(null);
      return;
    }
    setSlides((current) => current.filter((item) => item.id !== slide.id));
    const objectPath = getStoragePath(slide.image_url);
    if (objectPath) {
      const { error: removeError } = await supabase.storage.from("site-assets").remove([objectPath]);
      if (removeError) {
        setNotice({ message: `Photo retirée du diaporama, mais le fichier n’a pas pu être supprimé : ${removeError.message}`, error: true });
        setBusy(null);
        return;
      }
    }
    setNotice({ message: "Photo supprimée du diaporama.", error: false });
    setBusy(null);
  }

  return (
    <section className="admin-section site-media-manager" id="parametres">
      <div className="admin-section-heading">
        <div><p>Identité du site</p><h2>Logo et photos d’accueil</h2></div>
      </div>
      <p className="site-media-intro">Choisissez le logo affiché à côté du nom MONICA RESTO et gérez les photos qui défilent sur la page d’accueil.</p>
      {loading && <p role="status">Chargement des médias...</p>}
      {notice && <p className={`photo-status ${notice.error ? "error" : ""}`} role={notice.error ? "alert" : "status"}>{notice.message}</p>}

      <div className="site-logo-editor">
        <div className="site-logo-preview" aria-label="Aperçu du logo">
          {logoPreview || logoUrl
            ? <Image src={logoPreview ?? logoUrl ?? ""} alt="Aperçu du logo MONICA RESTO" fill sizes="120px" unoptimized />
            : <span>M</span>}
        </div>
        <div className="site-media-fields">
          <h3>Logo MONICA RESTO</h3>
          <p>Formats JPG, PNG ou WebP, jusqu’à 5 Mo. L’image sera utilisée dans l’en-tête du site.</p>
          <div className="photo-actions">
            <label className="photo-action" htmlFor="site-logo-file"><Upload size={14} /> {logoUrl ? "Choisir un nouveau logo" : "Choisir le logo"}</label>
            <input id="site-logo-file" className="photo-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseFile(event, "logo")} />
            {logoFile && (
              <>
                <button type="button" className="photo-action primary" disabled={busy !== null} onClick={() => void saveLogo()}>{busy === "logo" ? "Envoi..." : "Publier le logo"}</button>
                <button type="button" className="photo-action" disabled={busy !== null} onClick={() => cancelSelection("logo")}>Annuler</button>
              </>
            )}
            {logoUrl && !logoFile && <button type="button" className="photo-action danger" disabled={busy !== null} onClick={() => void removeLogo()}><Trash2 size={14} /> Supprimer le logo</button>}
          </div>
        </div>
      </div>

      <div className="homepage-slide-editor">
        <div className="site-media-fields">
          <h3>Diaporama de la page d’accueil</h3>
          <p>Les photos actives défilent automatiquement. Vous pouvez les activer, les masquer, les réordonner ou les supprimer.</p>
          <label className="photo-action" htmlFor="homepage-slide-file"><Upload size={14} /> Ajouter une photo</label>
          <input id="homepage-slide-file" className="photo-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseFile(event, "slide")} />
          {slideFile && (
            <div className="site-slide-staging">
              <div className="site-slide-staging-image">
                {slidePreview && <Image src={slidePreview} alt="Aperçu de la photo sélectionnée" fill sizes="160px" unoptimized />}
              </div>
              <div className="site-media-fields">
                <label htmlFor="slide-alt">Description de la photo</label>
                <input id="slide-alt" value={slideAlt} onChange={(event) => setSlideAlt(event.target.value)} maxLength={160} placeholder="Ex. Poulet braisé servi avec ses accompagnements" />
                <div className="photo-actions">
                  <button type="button" className="photo-action primary" disabled={busy !== null} onClick={() => void addSlide()}>{busy === "slide" ? "Envoi..." : "Ajouter au diaporama"}</button>
                  <button type="button" className="photo-action" disabled={busy !== null} onClick={() => cancelSelection("slide")}>Annuler</button>
                </div>
              </div>
            </div>
          )}
        </div>
        {busy === "slide" && (
          <div className="photo-upload-progress" role="progressbar" aria-label="Envoi de la photo d’accueil" aria-valuetext="Envoi en cours"><span /></div>
        )}
        {!loading && slides.length === 0 && <p className="site-media-empty">Aucune photo personnalisée. L’image par défaut reste visible tant que vous n’ajoutez pas de photo.</p>}
        <div className="site-slide-list">
          {[...slides].sort((a, b) => a.sort_order - b.sort_order).map((slide, index) => (
            <article className={`site-slide-item ${slide.is_active ? "" : "is-inactive"}`} key={slide.id}>
              <div className="site-slide-image">
                <Image src={slide.image_url} alt={slide.alt_text} fill sizes="(max-width: 640px) 100vw, 180px" unoptimized />
              </div>
              <div className="site-slide-copy">
                <strong>{slide.alt_text}</strong>
                <span>{slide.is_active ? "Visible sur la page d’accueil" : "Masquée"}</span>
                <div className="photo-actions">
                  <button type="button" className="photo-action" disabled={busy !== null || index === 0} onClick={() => void moveSlide(slide.id, -1)} aria-label="Déplacer la photo vers le haut"><ChevronUp size={14} /> Monter</button>
                  <button type="button" className="photo-action" disabled={busy !== null || index === slides.length - 1} onClick={() => void moveSlide(slide.id, 1)} aria-label="Déplacer la photo vers le bas"><ChevronDown size={14} /> Descendre</button>
                  <button type="button" className="photo-action" disabled={busy !== null} onClick={() => void setSlideActive(slide)}>{slide.is_active ? "Masquer" : "Activer"}</button>
                  <button type="button" className="photo-action danger" disabled={busy !== null} onClick={() => void deleteSlide(slide)}><Trash2 size={14} /> Supprimer</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
