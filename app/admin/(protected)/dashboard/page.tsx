"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, LayoutDashboard, LogOut, Settings, Tags, Trash2, Upload, UtensilsCrossed } from "lucide-react";
import { demoCategories, demoDishes, MenuCategory, MenuDish } from "@/app/data/menu";
import RestaurantMark from "@/app/components/RestaurantMark";
import SiteMediaManager from "./SiteMediaManager";
import { supabase } from "@/lib/supabase/client";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function getStoragePath(imageUrl: string | null) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!projectUrl || !imageUrl) return null;
  const prefix = `${projectUrl}/storage/v1/object/public/dish-images/`;
  if (!imageUrl.startsWith(prefix)) return null;
  return decodeURIComponent(imageUrl.slice(prefix.length).split("?")[0]);
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [databaseMenuReady, setDatabaseMenuReady] = useState(false);
  const [dishes, setDishes] = useState<MenuDish[]>(demoDishes);
  const [categories, setCategories] = useState<MenuCategory[]>(demoCategories);
  const [photoFiles, setPhotoFiles] = useState<Record<string, File>>({});
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>({});
  const [photoStatuses, setPhotoStatuses] = useState<Record<string, { message: string; error: boolean }>>({});
  const [workingDishId, setWorkingDishId] = useState<string | null>(null);
  const available = dishes.filter((dish) => dish.available).length;

  const loadDatabaseMenu = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setAuthError("");

    const { data: profile, error: profileError } = await supabase
      .from("admin_profiles")
      .select("user_id")
      .maybeSingle();
    if (profileError) {
      setIsAdmin(false);
      setAuthError("Impossible de vérifier les droits administrateur. Vérifiez la migration Supabase.");
      setLoading(false);
      return;
    }
    if (!profile) {
      setIsAdmin(false);
      setAuthError("Ce compte est connecté, mais n'a pas encore le rôle administrateur.");
      setLoading(false);
      return;
    }

    setIsAdmin(true);
    const { data: categoryRows, error: categoryError } = await supabase
      .from("categories")
      .select("id,name,sort_order")
      .order("sort_order");
    if (categoryError) {
      setAuthError("Impossible de charger les catégories. Vérifiez la migration Supabase.");
      setLoading(false);
      return;
    }

    const { data: dishRows, error: dishError } = await supabase
      .from("dishes")
      .select("id,name,description,price,category_id,image_url,available,popular")
      .order("sort_order");
    if (dishError) {
      setAuthError("Impossible de charger les plats. Vérifiez la migration Supabase.");
      setLoading(false);
      return;
    }

    setCategories(categoryRows.map((row) => ({ id: row.id, name: row.name, sortOrder: row.sort_order })));
    setDishes(dishRows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      price: row.price,
      categoryId: row.category_id ?? "",
      image: row.image_url,
      imageAlt: row.name,
      available: row.available,
      popular: row.popular,
    })));
    setDatabaseMenuReady(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthError("Impossible de vérifier la session. Réessayez de vous connecter.");
        return;
      }
      const currentEmail = data.session?.user.email ?? null;
      setSessionEmail(currentEmail);
      if (currentEmail) void loadDatabaseMenu();
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const currentEmail = session?.user.email ?? null;
      setSessionEmail(currentEmail);
      setIsAdmin(false);
      if (currentEmail) {
        void loadDatabaseMenu();
      } else {
        setDishes(demoDishes);
        setCategories(demoCategories);
        setDatabaseMenuReady(false);
        router.replace("/admin/login");
        router.refresh();
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [loadDatabaseMenu, router]);

  async function signOut() {
    if (!supabase) {
      setAuthError("La connexion Supabase n’est pas disponible.");
      return;
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError("La déconnexion n'a pas abouti. Réessayez.");
        return;
      }
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setAuthError("Impossible de joindre Supabase pour fermer la session.");
    }
  }

  function cancelPhoto(dishId: string) {
    setPhotoFiles((current) => {
      const next = { ...current };
      delete next[dishId];
      return next;
    });
    setPhotoPreviews((current) => {
      const next = { ...current };
      delete next[dishId];
      return next;
    });
    setPhotoStatuses((current) => ({ ...current, [dishId]: { message: "Sélection annulée.", error: false } }));
    const input = document.getElementById(`photo-${dishId}`);
    if (input instanceof HTMLInputElement) input.value = "";
  }

  function choosePhoto(dishId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES[file.type]) {
      setPhotoStatuses((current) => ({ ...current, [dishId]: { message: "Format refusé. Choisissez un fichier JPG, PNG ou WebP.", error: true } }));
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setPhotoStatuses((current) => ({ ...current, [dishId]: { message: "Le fichier dépasse la limite de 5 Mo.", error: true } }));
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setPhotoStatuses((current) => ({ ...current, [dishId]: { message: "Impossible de prévisualiser cette image.", error: true } }));
        return;
      }
      setPhotoFiles((current) => ({ ...current, [dishId]: file }));
      setPhotoPreviews((current) => ({ ...current, [dishId]: reader.result as string }));
      setPhotoStatuses((current) => ({ ...current, [dishId]: { message: "Aperçu prêt. Enregistrez pour publier la photo.", error: false } }));
    };
    reader.onerror = () => setPhotoStatuses((current) => ({ ...current, [dishId]: { message: "La lecture de cette image a échoué.", error: true } }));
    reader.readAsDataURL(file);
  }

  async function savePhoto(dish: MenuDish) {
    const file = photoFiles[dish.id];
    if (!supabase || !isAdmin || !databaseMenuReady || !file) return;
    const extension = ACCEPTED_IMAGE_TYPES[file.type];
    const objectPath = `${dish.id}/${crypto.randomUUID()}.${extension}`;
    setWorkingDishId(dish.id);
    setPhotoStatuses((current) => ({ ...current, [dish.id]: { message: "Envoi de la photo...", error: false } }));

    const { error: uploadError } = await supabase.storage
      .from("dish-images")
      .upload(objectPath, file, { cacheControl: "3600", contentType: file.type, upsert: false });
    if (uploadError) {
      setPhotoStatuses((current) => ({ ...current, [dish.id]: { message: `Échec de l'envoi : ${uploadError.message}`, error: true } }));
      setWorkingDishId(null);
      return;
    }

    const { data: publicUrl } = supabase.storage.from("dish-images").getPublicUrl(objectPath);
    const { error: updateError } = await supabase
      .from("dishes")
      .update({ image_url: publicUrl.publicUrl })
      .eq("id", dish.id);
    if (updateError) {
      const { error: cleanupError } = await supabase.storage.from("dish-images").remove([objectPath]);
      const cleanupMessage = cleanupError ? " Le fichier téléversé n'a pas pu être supprimé." : "";
      setPhotoStatuses((current) => ({ ...current, [dish.id]: { message: `La photo n'a pas été associée au plat : ${updateError.message}.${cleanupMessage}`, error: true } }));
      setWorkingDishId(null);
      return;
    }

    setDishes((current) => current.map((item) => item.id === dish.id ? { ...item, image: publicUrl.publicUrl } : item));
    setPhotoFiles((current) => { const next = { ...current }; delete next[dish.id]; return next; });
    setPhotoPreviews((current) => { const next = { ...current }; delete next[dish.id]; return next; });

    const oldPath = getStoragePath(dish.image);
    let status = "Photo enregistrée et associée au plat.";
    let error = false;
    if (oldPath && oldPath !== objectPath) {
      const { error: removeError } = await supabase.storage.from("dish-images").remove([oldPath]);
      if (removeError) {
        status = `Photo enregistrée, mais l'ancienne image n'a pas pu être supprimée : ${removeError.message}`;
        error = true;
      }
    }
    setPhotoStatuses((current) => ({ ...current, [dish.id]: { message: status, error } }));
    setWorkingDishId(null);
  }

  async function deletePhoto(dish: MenuDish) {
    if (!supabase || !isAdmin || !databaseMenuReady || !dish.image) return;
    setWorkingDishId(dish.id);
    const { error: updateError } = await supabase.from("dishes").update({ image_url: null }).eq("id", dish.id);
    if (updateError) {
      setPhotoStatuses((current) => ({ ...current, [dish.id]: { message: `La photo n'a pas pu être retirée du plat : ${updateError.message}`, error: true } }));
      setWorkingDishId(null);
      return;
    }

    setDishes((current) => current.map((item) => item.id === dish.id ? { ...item, image: null } : item));
    const objectPath = getStoragePath(dish.image);
    if (objectPath) {
      const { error: removeError } = await supabase.storage.from("dish-images").remove([objectPath]);
      if (removeError) {
        setPhotoStatuses((current) => ({ ...current, [dish.id]: { message: `Photo retirée du menu, mais le fichier Storage n'a pas pu être supprimé : ${removeError.message}`, error: true } }));
        setWorkingDishId(null);
        return;
      }
    }
    setPhotoStatuses((current) => ({ ...current, [dish.id]: { message: "Photo supprimée.", error: false } }));
    setWorkingDishId(null);
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link href="/" className="brand"><RestaurantMark /><span className="brand-wordmark"><strong>MONICA</strong><small>RESTO</small></span></Link>
        <nav aria-label="Administration">
          <Link className="active" href="/admin/dashboard"><LayoutDashboard size={18} /> Tableau de bord</Link>
          <Link href="/admin/dashboard#plats"><UtensilsCrossed size={18} /> Plats</Link>
          <Link href="/admin/dashboard#categories"><Tags size={18} /> Catégories</Link>
          <Link href="/admin/qr-codes"><Boxes size={18} /> QR codes</Link>
          <Link href="/admin/dashboard#parametres"><Settings size={18} /> Paramètres</Link>
        </nav>
        <Link href="/" className="admin-view">Voir le site</Link>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div><p>Administration</p><h1>Bonjour, Monica</h1></div>
          {sessionEmail ? (
            <button type="button" className="demo-badge auth-signout" onClick={signOut}><LogOut size={13} /> Déconnexion</button>
          ) : (
            <div className="demo-badge">Vérification de la session</div>
          )}
        </header>

        {authError && sessionEmail && <div className="admin-notice" role="alert">{authError}</div>}

        <section className="stats-grid" aria-label="Statistiques">
          <article><span><small>Plats</small><strong>{dishes.length}</strong></span></article>
          <article><span><small>Catégories</small><strong>{categories.length}</strong></span></article>
          <article><span><small>Disponibles</small><strong>{available}</strong></span></article>
          <article><span><small>Indisponibles</small><strong>{dishes.length - available}</strong></span></article>
        </section>

        <section className="admin-section" id="plats">
          <div className="admin-section-heading">
            <div><p>Carte digitale</p><h2>Photos des plats</h2></div>
          </div>
          <div className="admin-photo-note">
            {isAdmin
              ? "Choisissez une image depuis votre téléphone pour l’associer à un plat. Les fichiers JPG, PNG et WebP jusqu’à 5 Mo sont acceptés."
              : "Les produits affichés sont des exemples locaux. Pour publier une photo, configurez Supabase, connectez un administrateur autorisé et chargez les plats dans la base."}
          </div>
          {loading && <p role="status">Chargement du menu depuis Supabase...</p>}
          {!loading && databaseMenuReady && dishes.length === 0 && <p>Aucun plat n’est encore enregistré dans Supabase. Ajoutez d’abord la carte validée, puis associez ses photos.</p>}
          {!loading && dishes.length > 0 && (
            <div className="photo-manager">
              {dishes.map((dish) => {
                const preview = photoPreviews[dish.id] ?? dish.image;
                const categoryName = categories.find((category) => category.id === dish.categoryId)?.name ?? "Catégorie à définir";
                const status = photoStatuses[dish.id];
                const disabled = !isAdmin || !databaseMenuReady || workingDishId === dish.id;
                return (
                  <article className="photo-item" key={dish.id}>
                    <div className="photo-preview">
                      {preview
                        ? <Image src={preview} alt={dish.imageAlt ?? dish.name} fill sizes="(max-width: 640px) 100vw, 150px" unoptimized />
                        : <div className="missing-photo"><span>Photo à fournir</span></div>}
                    </div>
                    <div className="photo-details">
                      <h3>{dish.name}</h3>
                      <p>Catégorie : {categoryName}. Prix : {dish.price.toLocaleString("fr-FR")} FCFA</p>
                      <div className="photo-actions">
                        <label className="photo-action" htmlFor={`photo-${dish.id}`}>
                          <Upload size={14} /> {dish.image ? "Choisir une autre photo" : "Ajouter une photo"}
                        </label>
                        <input
                          id={`photo-${dish.id}`}
                          className="photo-file-input"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => choosePhoto(dish.id, event)}
                        />
                        {photoFiles[dish.id] && (
                          <>
                            <button type="button" className="photo-action primary" disabled={disabled} onClick={() => void savePhoto(dish)}>
                              {workingDishId === dish.id ? "Enregistrement..." : "Enregistrer"}
                            </button>
                            <button type="button" className="photo-action" disabled={disabled} onClick={() => cancelPhoto(dish.id)}>
                              Annuler
                            </button>
                          </>
                        )}
                        {dish.image && (
                          <button type="button" className="photo-action danger" disabled={disabled} onClick={() => void deletePhoto(dish)}>
                            <Trash2 size={14} /> Supprimer
                          </button>
                        )}
                      </div>
                      {workingDishId === dish.id && (
                        <div className="photo-upload-progress" role="progressbar" aria-label={`Envoi de la photo de ${dish.name}`} aria-valuetext="Envoi en cours">
                          <span />
                        </div>
                      )}
                      {status && <p className={`photo-status ${status.error ? "error" : ""}`} role={status.error ? "alert" : "status"}>{status.message}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        {isAdmin && <SiteMediaManager />}
      </main>
    </div>
  );
}
