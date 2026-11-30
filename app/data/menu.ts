export type MenuCategory = { id: string; name: string; sortOrder: number };
export type MenuDish = {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  image: string | null;
  imageAlt?: string;
  available: boolean;
  popular?: boolean;
  stockQuantity?: number | null;
};

export type MenuCategoryRow = {
  id: string;
  name: string;
  sort_order: number;
};

export type MenuDishRow = {
  id: string;
  name: string;
  description: string;
  price: number;
  category_id: string | null;
  image_url: string | null;
  available: boolean;
  popular: boolean;
  stock_quantity?: number | null;
};

export function mapMenuCategory(row: MenuCategoryRow): MenuCategory {
  return { id: row.id, name: row.name, sortOrder: row.sort_order };
}

export function mapMenuDish(row: MenuDishRow): MenuDish {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    categoryId: row.category_id ?? "",
    image: row.image_url,
    imageAlt: row.name,
    available: row.available && (row.stock_quantity == null || row.stock_quantity > 0),
    popular: row.popular,
    stockQuantity: row.stock_quantity,
  };
}

export const demoCategories: MenuCategory[] = [
  { id: "entrees", name: "Entrées", sortOrder: 1 },
  { id: "senegalais", name: "Plats togolais", sortOrder: 2 },
  { id: "grillades", name: "Grillades", sortOrder: 3 },
  { id: "poissons", name: "Poissons & fruits de mer", sortOrder: 4 },
  { id: "burgers", name: "Burgers & sandwichs", sortOrder: 5 },
  { id: "pizzas", name: "Pizzas", sortOrder: 6 },
  { id: "boissons", name: "Boissons", sortOrder: 7 },
  { id: "desserts", name: "Desserts", sortOrder: 8 },
  { id: "accompagnements", name: "Accompagnements", sortOrder: 9 },
];

export const demoDishes: MenuDish[] = [
  { id: "1", name: "Thiéboudienne", description: "Riz au poisson, légumes frais et sauce traditionnelle.", price: 6500, categoryId: "senegalais", image: null, available: true },
  { id: "2", name: "Yassa au poulet", description: "Poulet mijoté aux oignons et au citron, avec son accompagnement.", price: 6000, categoryId: "senegalais", image: null, available: true },
  { id: "3", name: "Brochettes mixtes", description: "Brochettes grillées, servies avec riz et salade fraîche.", price: 8000, categoryId: "grillades", image: "/images/menu/grillades/brochettes-mixtes.jpg", imageAlt: "Brochettes de viande grillées servies avec du riz", available: true, popular: true },
  { id: "4", name: "Salade fraîcheur", description: "Crudités, avocat, fromage frais et vinaigrette citronnée.", price: 3500, categoryId: "entrees", image: "/images/menu/entrees/salade-fraicheur.jpg", imageAlt: "Assiette gastronomique colorée avec avocat et légumes frais", available: true },
  { id: "5", name: "Poisson braisé", description: "Poisson grillé au citron et aux herbes, accompagné de légumes.", price: 7500, categoryId: "poissons", image: "/images/menu/poissons/poisson-braise.jpg", imageAlt: "Poisson grillé servi avec citron et herbes fraîches", available: true },
  { id: "6", name: "Burger Monica", description: "Bœuf grillé, cheddar, crudités et sauce signature.", price: 5500, categoryId: "burgers", image: "/images/menu/burgers/burger-monica.jpg", imageAlt: "Cheeseburgers servis avec des frites", available: true },
  { id: "7", name: "Pizza gourmande", description: "Sauce tomate, viande, légumes et fromage fondant.", price: 7000, categoryId: "pizzas", image: "/images/menu/pizzas/pizza-gourmande.jpg", imageAlt: "Pizzas garnies de viande, légumes et fromage", available: true },
  { id: "8", name: "Jus naturel", description: "Assortiment de jus frais du jour. Composition à confirmer.", price: 2000, categoryId: "boissons", image: "/images/menu/boissons/jus-naturel.jpg", imageAlt: "Verres de jus de fruits frais servis avec des fruits", available: true },
  { id: "9", name: "Tiramisu maison", description: "Crème légère, café et cacao fin.", price: 3000, categoryId: "desserts", image: "/images/menu/desserts/tiramisu.jpg", imageAlt: "Verrine de tiramisu au café et au cacao", available: true },
  { id: "10", name: "Poulet braisé", description: "Poulet grillé à la braise et servi avec son accompagnement.", price: 6500, categoryId: "grillades", image: "/images/menu/grillades/poulet-braise.jpg", imageAlt: "Poulet braisé servi avec du riz et des herbes fraîches", available: true, popular: true },
  { id: "11", name: "Tilapia braisé", description: "Tilapia braisé présenté avec ses accompagnements.", price: 7500, categoryId: "poissons", image: "/images/menu/poissons/tilapia-braise.jpg", imageAlt: "Tilapia grillé présenté avec des herbes et du citron", available: true, popular: true },
  { id: "12", name: "Alloco", description: "Bananes plantain frites, dorées et fondantes.", price: 2500, categoryId: "accompagnements", image: "/images/menu/accompagnements/alloco.jpg", imageAlt: "Tranches de bananes plantain frites servies sur une assiette", available: true },
  { id: "13", name: "Jus de bissap", description: "Boisson fraîche à l'hibiscus, servie avec une touche citronnée.", price: 1500, categoryId: "boissons", image: "/images/menu/boissons/jus-bissap.jpg", imageAlt: "Verre de thé glacé à l'hibiscus rouge", available: true },
  { id: "14", name: "Jus de gingembre", description: "Jus frais de gingembre et citron vert.", price: 1500, categoryId: "boissons", image: "/images/menu/boissons/jus-gingembre.jpg", imageAlt: "Jus frais au gingembre et au citron vert", available: true },
  { id: "15", name: "Jus de bouye", description: "Boisson au fruit du baobab. Description à confirmer.", price: 1500, categoryId: "boissons", image: null, available: true },
];
