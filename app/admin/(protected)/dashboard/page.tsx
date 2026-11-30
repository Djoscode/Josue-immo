"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Boxes, LayoutDashboard, LogOut, Settings, Tags, Trash2, Upload, UtensilsCrossed } from "lucide-react";
import {
  demoCategories,
  demoDishes,
  mapMenuCategory,
  mapMenuDish,
  MenuCategory,
  MenuDish,
} from "@/app/data/menu";
import RestaurantMark from "@/app/components/RestaurantMark";
import SiteMediaManager from "./SiteMediaManager";
import OrderSummary from "./OrderSummary";
import { supabase } from "@/lib/supabase/client";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type DishDraft = {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  available: boolean;
  popular: boolean;
  stockQuantity: string;
};

type RestaurantSettingsDraft = {
  name: string;
  slogan: string;
  description: string;
  phone: string;
  address: string;
  openingHours: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
  allowCashOnDelivery: boolean;
  allowPayAtPickup: boolean;
};

const emptyDishDraft: DishDraft = {
  name: "",
  description: "",
  price: "0",
  categoryId: "",
  available: true,
  popular: false,
  stockQuantity: "",
};

function getDishDraft(dish: MenuDish): DishDraft {
  return {
    name: dish.name,
    description: dish.description,
    price: String(dish.price),
    categoryId: dish.categoryId,
    available: dish.available,
    popular: Boolean(dish.popular),
    stockQuantity: dish.stockQuantity == null ? "" : String(dish.stockQuantity),
  };
}

function getStoragePath(imageUrl: string | null) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!projectUrl || !imageUrl) return null;
  const prefix = `${projectUrl}/storage/v1/object/public/dish-images/`;
  if (!imageUrl.startsWith(prefix)) return null;
  return decodeURIComponent(imageUrl.slice(prefix.length).split("?")[0]);
}

function getSocialLink(value: unknown, key: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const link = Reflect.get(value, key);
  return typeof link === "string" ? link : "";
}

function isSecureSocialUrl(value: string) {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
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
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryDrafts, setCategoryDrafts] = useState<Record<string, string>>({});
  const [newDishDraft, setNewDishDraft] = useState<DishDraft>(emptyDishDraft);
  const [dishDrafts, setDishDrafts] = useState<Record<string, DishDraft>>({});
  const [settingsDraft, setSettingsDraft] = useState<RestaurantSettingsDraft>({
    name: "MONICA RESTO",
    slogan: "Le goût du plaisir",
    description: "",
    phone: "",
    address: "",
    openingHours: "",
    instagram: "",
    facebook: "",
    whatsapp: "",
    allowCashOnDelivery: true,
    allowPayAtPickup: true,
  });
  const [adminActionStatus, setAdminActionStatus] = useState<{ message: string; error: boolean } | null>(null);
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
    const [categoryResult, dishResult, settingsResult] = await Promise.all([
      supabase.from("categories").select("id,name,sort_order").order("sort_order"),
      supabase.from("dishes").select("id,name,description,price,category_id,image_url,available,popular,stock_quantity").order("sort_order"),
      supabase.from("restaurant_settings").select("name,slogan,description,phone,address,opening_hours,social_links,allow_cash_on_delivery,allow_pay_at_pickup").eq("id", 1).maybeSingle(),
    ]);
    const loadError = categoryResult.error ?? dishResult.error ?? settingsResult.error;
    if (loadError) {
      setAuthError(`Impossible de charger les données administratives : ${loadError.message}`);
      setLoading(false);
      return;
    }

    setCategories((categoryResult.data ?? []).map(mapMenuCategory));
    setDishes((dishResult.data ?? []).map(mapMenuDish));
    setSettingsDraft({
      name: settingsResult.data?.name ?? "MONICA RESTO",
      slogan: settingsResult.data?.slogan ?? "Le goût du plaisir",
      description: settingsResult.data?.description ?? "",
      phone: settingsResult.data?.phone ?? "",
      address: settingsResult.data?.address ?? "",
      openingHours: settingsResult.data?.opening_hours ?? "",
      instagram: getSocialLink(settingsResult.data?.social_links, "instagram"),
      facebook: getSocialLink(settingsResult.data?.social_links, "facebook"),
      whatsapp: getSocialLink(settingsResult.data?.social_links, "whatsapp"),
      allowCashOnDelivery: settingsResult.data?.allow_cash_on_delivery ?? true,
      allowPayAtPickup: settingsResult.data?.allow_pay_at_pickup ?? true,
    });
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

  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!supabase || !isAdmin || !databaseMenuReady || name.length < 2) {
      setAdminActionStatus({ message: "Saisissez un nom de catégorie d’au moins deux caractères.", error: true });
      return;
    }

    const { data, error } = await supabase
      .from("categories")
      .insert({ name, sort_order: Math.max(0, ...categories.map((category) => category.sortOrder)) + 10 })
      .select("id,name,sort_order")
      .single();
    if (error) {
      setAdminActionStatus({ message: `Création impossible : ${error.message}`, error: true });
      return;
    }

    setCategories((current) => [...current, mapMenuCategory(data)].sort((a, b) => a.sortOrder - b.sortOrder));
    setNewCategoryName("");
    setAdminActionStatus({ message: "Catégorie créée.", error: false });
  }

  async function saveCategory(category: MenuCategory) {
    if (!supabase || !isAdmin || !databaseMenuReady) return;
    const name = (categoryDrafts[category.id] ?? category.name).trim();
    if (name.length < 2) {
      setAdminActionStatus({ message: "Le nom de catégorie doit contenir au moins deux caractères.", error: true });
      return;
    }
    const { error } = await supabase.from("categories").update({ name }).eq("id", category.id);
    if (error) {
      setAdminActionStatus({ message: `Modification impossible : ${error.message}`, error: true });
      return;
    }
    setCategories((current) => current.map((item) => item.id === category.id ? { ...item, name } : item));
    setCategoryDrafts((current) => { const next = { ...current }; delete next[category.id]; return next; });
    setAdminActionStatus({ message: "Catégorie mise à jour.", error: false });
  }

  async function deleteCategory(category: MenuCategory) {
    if (!supabase || !isAdmin || !databaseMenuReady) return;
    if (!window.confirm(`Supprimer la catégorie « ${category.name} » ? Les plats resteront sans catégorie.`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", category.id);
    if (error) {
      setAdminActionStatus({ message: `Suppression impossible : ${error.message}`, error: true });
      return;
    }
    setCategories((current) => current.filter((item) => item.id !== category.id));
    setDishes((current) => current.map((dish) => dish.categoryId === category.id ? { ...dish, categoryId: "" } : dish));
    setAdminActionStatus({ message: "Catégorie supprimée.", error: false });
  }

  async function addDish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !isAdmin || !databaseMenuReady) return;
    const price = Number(newDishDraft.price);
    const stockQuantity = newDishDraft.stockQuantity.trim() ? Number(newDishDraft.stockQuantity) : null;
    if (newDishDraft.name.trim().length < 2 || !Number.isSafeInteger(price) || price < 0 || (stockQuantity !== null && (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0))) {
      setAdminActionStatus({ message: "Vérifiez le nom, le prix en FCFA et le stock disponible.", error: true });
      return;
    }
    const { data: lastDish, error: orderError } = await supabase
      .from("dishes")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (orderError) {
      setAdminActionStatus({ message: `Impossible de déterminer l’ordre du menu : ${orderError.message}`, error: true });
      return;
    }
    const { data, error } = await supabase
      .from("dishes")
      .insert({
        name: newDishDraft.name.trim(),
        description: newDishDraft.description.trim(),
        price,
        category_id: newDishDraft.categoryId || null,
        available: newDishDraft.available,
        popular: newDishDraft.popular,
        stock_quantity: stockQuantity,
        sort_order: (lastDish?.sort_order ?? 0) + 10,
      })
      .select("id,name,description,price,category_id,image_url,available,popular,stock_quantity")
      .single();
    if (error) {
      setAdminActionStatus({ message: `Création impossible : ${error.message}`, error: true });
      return;
    }
    setDishes((current) => [...current, mapMenuDish(data)]);
    setNewDishDraft(emptyDishDraft);
    setAdminActionStatus({ message: "Plat ajouté au menu.", error: false });
  }

  async function saveDish(dish: MenuDish) {
    if (!supabase || !isAdmin || !databaseMenuReady) return;
    const draft = dishDrafts[dish.id] ?? getDishDraft(dish);
    const price = Number(draft.price);
    const stockQuantity = draft.stockQuantity.trim() ? Number(draft.stockQuantity) : null;
    if (draft.name.trim().length < 2 || !Number.isSafeInteger(price) || price < 0 || (stockQuantity !== null && (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0))) {
      setAdminActionStatus({ message: "Vérifiez le nom, le prix en FCFA et le stock disponible.", error: true });
      return;
    }
    const updates = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      price,
      category_id: draft.categoryId || null,
      available: draft.available,
      popular: draft.popular,
      stock_quantity: stockQuantity,
    };
    const { data, error } = await supabase
      .from("dishes")
      .update(updates)
      .eq("id", dish.id)
      .select("id,name,description,price,category_id,image_url,available,popular,stock_quantity")
      .single();
    if (error) {
      setAdminActionStatus({ message: `Modification impossible : ${error.message}`, error: true });
      return;
    }
    setDishes((current) => current.map((item) => item.id === dish.id ? mapMenuDish(data) : item));
    setDishDrafts((current) => { const next = { ...current }; delete next[dish.id]; return next; });
    setAdminActionStatus({ message: "Plat mis à jour.", error: false });
  }

  function updateDishDraft(dish: MenuDish, changes: Partial<DishDraft>) {
    setDishDrafts((current) => ({
      ...current,
      [dish.id]: { ...(current[dish.id] ?? getDishDraft(dish)), ...changes },
    }));
  }

  async function deleteDish(dish: MenuDish) {
    if (!supabase || !isAdmin || !databaseMenuReady) return;
    if (!window.confirm(`Supprimer « ${dish.name} » du menu ?`)) return;
    const { error } = await supabase.from("dishes").delete().eq("id", dish.id);
    if (error) {
      setAdminActionStatus({ message: `Suppression impossible : ${error.message}`, error: true });
      return;
    }
    setDishes((current) => current.filter((item) => item.id !== dish.id));
    const objectPath = getStoragePath(dish.image);
    if (objectPath) {
      const { error: removeError } = await supabase.storage.from("dish-images").remove([objectPath]);
      if (removeError) {
        setAdminActionStatus({ message: `Plat supprimé, mais son ancienne photo n’a pas pu être supprimée : ${removeError.message}`, error: true });
        return;
      }
    }
    setAdminActionStatus({ message: "Plat supprimé du menu.", error: false });
  }

  async function saveRestaurantSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !isAdmin || !databaseMenuReady) return;
    const name = settingsDraft.name.trim();
    if (name.length < 2) {
      setAdminActionStatus({ message: "Le nom du restaurant doit contenir au moins deux caractères.", error: true });
      return;
    }
    const socialLinks = {
      instagram: settingsDraft.instagram.trim(),
      facebook: settingsDraft.facebook.trim(),
      whatsapp: settingsDraft.whatsapp.trim(),
    };
    const invalidSocialLink = Object.entries(socialLinks).find(([, value]) => !isSecureSocialUrl(value));
    if (invalidSocialLink) {
      setAdminActionStatus({ message: "Les liens des réseaux sociaux doivent être des adresses HTTPS valides.", error: true });
      return;
    }
    const { error } = await supabase
      .from("restaurant_settings")
      .update({
        name,
        slogan: settingsDraft.slogan.trim(),
        description: settingsDraft.description.trim(),
        phone: settingsDraft.phone.trim() || null,
        address: settingsDraft.address.trim() || null,
        opening_hours: settingsDraft.openingHours.trim() || null,
        social_links: socialLinks,
        allow_cash_on_delivery: settingsDraft.allowCashOnDelivery,
        allow_pay_at_pickup: settingsDraft.allowPayAtPickup,
      })
      .eq("id", 1);
    if (error) {
      setAdminActionStatus({ message: `Enregistrement impossible : ${error.message}`, error: true });
      return;
    }
    setSettingsDraft((current) => ({ ...current, name }));
    setAdminActionStatus({ message: "Informations du restaurant et du pied de page enregistrées.", error: false });
  }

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
          <Link href="/admin/orders"><UtensilsCrossed size={18} /> Commandes</Link>
          <Link href="/admin/kitchen"><UtensilsCrossed size={18} /> Cuisine</Link>
          <Link href="/admin/delivery"><Settings size={18} /> Zones de livraison</Link>
          <Link href="/admin/addons"><Settings size={18} /> Suppléments</Link>
          <Link href="/admin/promotions"><Settings size={18} /> Promotions</Link>
          <Link href="/admin/qr-codes"><Boxes size={18} /> QR codes</Link>
          <Link href="/admin/dashboard#parametres"><Settings size={18} /> Paramètres du restaurant</Link>
          <Link href="/admin/dashboard#medias"><Settings size={18} /> Logo et photos</Link>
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
        <OrderSummary />

        {adminActionStatus && (
          <p className={`admin-action-status ${adminActionStatus.error ? "error" : ""}`} role={adminActionStatus.error ? "alert" : "status"}>
            {adminActionStatus.message}
          </p>
        )}

        <section className="admin-section" id="categories">
          <div className="admin-section-heading">
            <div><p>Organisation</p><h2>Catégories du menu</h2></div>
          </div>
          <form className="admin-data-form admin-category-create" onSubmit={(event) => void addCategory(event)}>
            <label className="admin-field">
              Nouvelle catégorie
              <input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} maxLength={80} required />
            </label>
            <button type="submit" className="photo-action primary" disabled={!isAdmin || !databaseMenuReady}>Ajouter une catégorie</button>
          </form>
          <div className="admin-category-list">
            {categories.map((category) => (
              <div className="admin-category-row" key={category.id}>
                <input
                  aria-label={`Nom de la catégorie ${category.name}`}
                  value={categoryDrafts[category.id] ?? category.name}
                  onChange={(event) => setCategoryDrafts((current) => ({ ...current, [category.id]: event.target.value }))}
                  maxLength={80}
                  disabled={!isAdmin || !databaseMenuReady}
                />
                <button type="button" className="photo-action primary" disabled={!isAdmin || !databaseMenuReady} onClick={() => void saveCategory(category)}>Enregistrer</button>
                <button type="button" className="photo-action danger" disabled={!isAdmin || !databaseMenuReady} onClick={() => void deleteCategory(category)} aria-label={`Supprimer la catégorie ${category.name}`}>
                  <Trash2 size={14} /> Supprimer
                </button>
              </div>
            ))}
            {!loading && categories.length === 0 && <p>Aucune catégorie n’est enregistrée. Ajoutez les catégories validées par la propriétaire.</p>}
          </div>
        </section>

        <section className="admin-section" id="plats">
          <div className="admin-section-heading">
            <div><p>Carte digitale</p><h2>Plats et boissons</h2></div>
          </div>
          <form className="admin-data-form" onSubmit={(event) => void addDish(event)}>
            <label className="admin-field">
              Nom du produit
              <input value={newDishDraft.name} onChange={(event) => setNewDishDraft((current) => ({ ...current, name: event.target.value }))} maxLength={120} required disabled={!isAdmin || !databaseMenuReady} />
            </label>
            <label className="admin-field">
              Description
              <textarea value={newDishDraft.description} onChange={(event) => setNewDishDraft((current) => ({ ...current, description: event.target.value }))} disabled={!isAdmin || !databaseMenuReady} />
            </label>
            <label className="admin-field">
              Prix en FCFA (0 = à confirmer)
              <input type="number" min={0} step={1} value={newDishDraft.price} onChange={(event) => setNewDishDraft((current) => ({ ...current, price: event.target.value }))} required disabled={!isAdmin || !databaseMenuReady} />
            </label>
            <label className="admin-field">
              Catégorie
              <select value={newDishDraft.categoryId} onChange={(event) => setNewDishDraft((current) => ({ ...current, categoryId: event.target.value }))} disabled={!isAdmin || !databaseMenuReady}>
                <option value="">Sans catégorie</option>
                {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="admin-field">
              Stock disponible (vide = illimité)
              <input type="number" min={0} step={1} value={newDishDraft.stockQuantity} onChange={(event) => setNewDishDraft((current) => ({ ...current, stockQuantity: event.target.value }))} disabled={!isAdmin || !databaseMenuReady} />
            </label>
            <label className="admin-checkbox"><input type="checkbox" checked={newDishDraft.available} onChange={(event) => setNewDishDraft((current) => ({ ...current, available: event.target.checked }))} disabled={!isAdmin || !databaseMenuReady} /> Disponible</label>
            <label className="admin-checkbox"><input type="checkbox" checked={newDishDraft.popular} onChange={(event) => setNewDishDraft((current) => ({ ...current, popular: event.target.checked }))} disabled={!isAdmin || !databaseMenuReady} /> Mettre en avant</label>
            <button type="submit" className="photo-action primary" disabled={!isAdmin || !databaseMenuReady}>Ajouter au menu</button>
          </form>

          <div className="admin-record-list">
            {dishes.map((dish) => {
              const draft = dishDrafts[dish.id] ?? getDishDraft(dish);
              const categoryName = categories.find((category) => category.id === dish.categoryId)?.name ?? "Sans catégorie";
              return (
                <details className="admin-record" key={dish.id}>
                  <summary><strong>{dish.name}</strong><span>{categoryName} · {dish.price.toLocaleString("fr-FR")} FCFA</span></summary>
                  <form className="admin-data-form" onSubmit={(event) => { event.preventDefault(); void saveDish(dish); }}>
                    <label className="admin-field">
                      Nom
                      <input value={draft.name} onChange={(event) => updateDishDraft(dish, { name: event.target.value })} maxLength={120} required disabled={!isAdmin || !databaseMenuReady} />
                    </label>
                    <label className="admin-field">
                      Description
                      <textarea value={draft.description} onChange={(event) => updateDishDraft(dish, { description: event.target.value })} disabled={!isAdmin || !databaseMenuReady} />
                    </label>
                    <label className="admin-field">
                      Prix en FCFA (0 = à confirmer)
                      <input type="number" min={0} step={1} value={draft.price} onChange={(event) => updateDishDraft(dish, { price: event.target.value })} required disabled={!isAdmin || !databaseMenuReady} />
                    </label>
                    <label className="admin-field">
                      Catégorie
                      <select value={draft.categoryId} onChange={(event) => updateDishDraft(dish, { categoryId: event.target.value })} disabled={!isAdmin || !databaseMenuReady}>
                        <option value="">Sans catégorie</option>
                        {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
                      </select>
                    </label>
                    <label className="admin-field">
                      Stock disponible (vide = illimité)
                      <input type="number" min={0} step={1} value={draft.stockQuantity} onChange={(event) => updateDishDraft(dish, { stockQuantity: event.target.value })} disabled={!isAdmin || !databaseMenuReady} />
                    </label>
                    <label className="admin-checkbox"><input type="checkbox" checked={draft.available} onChange={(event) => updateDishDraft(dish, { available: event.target.checked })} disabled={!isAdmin || !databaseMenuReady} /> Disponible</label>
                    <label className="admin-checkbox"><input type="checkbox" checked={draft.popular} onChange={(event) => updateDishDraft(dish, { popular: event.target.checked })} disabled={!isAdmin || !databaseMenuReady} /> Mettre en avant</label>
                    <div className="photo-actions">
                      <button type="submit" className="photo-action primary" disabled={!isAdmin || !databaseMenuReady}>Enregistrer les modifications</button>
                      <button type="button" className="photo-action danger" disabled={!isAdmin || !databaseMenuReady} onClick={() => void deleteDish(dish)}><Trash2 size={14} /> Supprimer le produit</button>
                    </div>
                  </form>
                </details>
              );
            })}
          </div>
        </section>

        <section className="admin-section" id="parametres">
          <div className="admin-section-heading">
            <div><p>Informations publiques</p><h2>Paramètres du restaurant</h2></div>
          </div>
          <p>Les champs ci-dessous servent à personnaliser les informations et les liens affichés dans le pied de page du site.</p>
          <form className="admin-data-form" onSubmit={(event) => void saveRestaurantSettings(event)}>
            <label className="admin-field">Nom du restaurant<input value={settingsDraft.name} onChange={(event) => setSettingsDraft((current) => ({ ...current, name: event.target.value }))} maxLength={120} required disabled={!isAdmin || !databaseMenuReady} /></label>
            <label className="admin-field">Slogan<input value={settingsDraft.slogan} onChange={(event) => setSettingsDraft((current) => ({ ...current, slogan: event.target.value }))} maxLength={160} disabled={!isAdmin || !databaseMenuReady} /></label>
            <label className="admin-field">Description<textarea value={settingsDraft.description} onChange={(event) => setSettingsDraft((current) => ({ ...current, description: event.target.value }))} disabled={!isAdmin || !databaseMenuReady} /></label>
            <p className="admin-form-section-label">Coordonnées affichées dans le pied de page</p>
            <label className="admin-field">Téléphone<input type="tel" value={settingsDraft.phone} onChange={(event) => setSettingsDraft((current) => ({ ...current, phone: event.target.value }))} maxLength={40} disabled={!isAdmin || !databaseMenuReady} /></label>
            <label className="admin-field">Adresse<input value={settingsDraft.address} onChange={(event) => setSettingsDraft((current) => ({ ...current, address: event.target.value }))} maxLength={240} disabled={!isAdmin || !databaseMenuReady} /></label>
            <label className="admin-field">Horaires<textarea value={settingsDraft.openingHours} onChange={(event) => setSettingsDraft((current) => ({ ...current, openingHours: event.target.value }))} disabled={!isAdmin || !databaseMenuReady} /></label>
            <p className="admin-form-section-label">Réseaux sociaux du pied de page (liens HTTPS)</p>
            <label className="admin-field">Instagram<input type="url" value={settingsDraft.instagram} onChange={(event) => setSettingsDraft((current) => ({ ...current, instagram: event.target.value }))} maxLength={300} placeholder="https://instagram.com/..." disabled={!isAdmin || !databaseMenuReady} /></label>
            <label className="admin-field">Facebook<input type="url" value={settingsDraft.facebook} onChange={(event) => setSettingsDraft((current) => ({ ...current, facebook: event.target.value }))} maxLength={300} placeholder="https://facebook.com/..." disabled={!isAdmin || !databaseMenuReady} /></label>
            <label className="admin-field">WhatsApp<input type="url" value={settingsDraft.whatsapp} onChange={(event) => setSettingsDraft((current) => ({ ...current, whatsapp: event.target.value }))} maxLength={300} placeholder="https://wa.me/..." disabled={!isAdmin || !databaseMenuReady} /></label>
            <p className="admin-form-section-label">Modes de paiement hors ligne</p>
            <label className="admin-checkbox"><input type="checkbox" checked={settingsDraft.allowCashOnDelivery} onChange={(event) => setSettingsDraft((current) => ({ ...current, allowCashOnDelivery: event.target.checked }))} disabled={!isAdmin || !databaseMenuReady} /> Autoriser le paiement à la livraison</label>
            <label className="admin-checkbox"><input type="checkbox" checked={settingsDraft.allowPayAtPickup} onChange={(event) => setSettingsDraft((current) => ({ ...current, allowPayAtPickup: event.target.checked }))} disabled={!isAdmin || !databaseMenuReady} /> Autoriser le paiement au retrait</label>
            <button type="submit" className="photo-action primary" disabled={!isAdmin || !databaseMenuReady}>Enregistrer les informations</button>
          </form>
        </section>

        <section className="admin-section" id="photos">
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
