alter table public.restaurant_settings
  add column if not exists allow_cash_on_delivery boolean not null default true,
  add column if not exists allow_pay_at_pickup boolean not null default true;

alter table public.dishes
  add column if not exists stock_quantity integer check (stock_quantity is null or stock_quantity >= 0);

create table public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null check (char_length(recipient_name) between 2 and 120),
  phone text not null check (phone ~ '^\+228[0-9]{8}$'),
  city text not null check (char_length(city) between 2 and 100),
  neighborhood text not null check (char_length(neighborhood) between 2 and 120),
  address text not null check (char_length(address) between 3 and 300),
  landmark text not null default '',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  city text not null check (char_length(city) between 2 and 100),
  neighborhood text not null check (char_length(neighborhood) between 2 and 120),
  delivery_fee integer not null check (delivery_fee >= 0),
  minimum_order integer not null default 0 check (minimum_order >= 0),
  estimated_minutes integer not null default 45 check (estimated_minutes between 1 and 360),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city, neighborhood)
);

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9-]{3,30}$'),
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  minimum_subtotal integer not null default 0 check (minimum_subtotal >= 0),
  maximum_discount integer check (maximum_discount is null or maximum_discount >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at),
  check (discount_type <> 'percentage' or discount_value <= 100)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references auth.users(id) on delete restrict,
  customer_name text not null,
  customer_phone text not null check (customer_phone ~ '^\+228[0-9]{8}$'),
  fulfillment_type text not null check (fulfillment_type in ('delivery', 'pickup')),
  delivery_zone_id uuid references public.delivery_zones(id) on delete set null,
  delivery_city text,
  delivery_neighborhood text,
  delivery_address text,
  delivery_landmark text not null default '',
  payment_method text not null check (payment_method in ('cash_on_delivery', 'pay_at_pickup')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  status text not null default 'received' check (status in ('received', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled')),
  subtotal integer not null check (subtotal >= 0),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  discount integer not null default 0 check (discount >= 0 and discount <= subtotal + delivery_fee),
  promo_code text,
  total integer not null check (total = subtotal + delivery_fee - discount),
  customer_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (fulfillment_type = 'delivery' and delivery_zone_id is not null and delivery_address is not null)
    or (fulfillment_type = 'pickup' and delivery_zone_id is null and delivery_address is null)
  ),
  check (
    (fulfillment_type = 'delivery' and payment_method = 'cash_on_delivery')
    or (fulfillment_type = 'pickup' and payment_method = 'pay_at_pickup')
  )
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  dish_id uuid references public.dishes(id) on delete set null,
  dish_name text not null,
  unit_price integer not null check (unit_price >= 0),
  extras_total integer not null default 0 check (extras_total >= 0),
  addon_snapshot jsonb not null default '[]'::jsonb,
  quantity integer not null check (quantity between 1 and 20),
  line_total integer not null check (line_total = (unit_price + extras_total) * quantity),
  created_at timestamptz not null default now()
);

create table public.dish_addons (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references public.dishes(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  price_extra integer not null default 0 check (price_extra >= 0),
  available boolean not null default true,
  created_at timestamptz not null default now(),
  unique (dish_id, name)
);

create table public.customer_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  dish_id uuid not null references public.dishes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, dish_id)
);

create table public.customer_loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid unique references public.orders(id) on delete set null,
  points integer not null check (points <> 0),
  reason text not null,
  created_at timestamptz not null default now()
);

create table public.customer_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index customer_addresses_user_idx on public.customer_addresses(user_id);
create index delivery_zones_active_idx on public.delivery_zones(active, city, neighborhood);
create index orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index orders_status_created_idx on public.orders(status, created_at desc);
create index order_items_order_idx on public.order_items(order_id);
create index dish_addons_dish_available_idx on public.dish_addons(dish_id, available);
create index promo_codes_active_idx on public.promo_codes(active, starts_at, ends_at);
create index customer_notifications_user_created_idx on public.customer_notifications(user_id, created_at desc);

create or replace function public.get_public_promo_code(p_code text)
returns table (
  code text,
  discount_type text,
  discount_value integer,
  minimum_subtotal integer,
  maximum_discount integer,
  usage_limit integer,
  uses_count integer,
  starts_at timestamptz,
  ends_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.code, p.discount_type, p.discount_value, p.minimum_subtotal,
         p.maximum_discount, p.usage_limit, p.uses_count, p.starts_at, p.ends_at
  from public.promo_codes as p
  where p.code = upper(btrim(coalesce(p_code, '')))
    and p.active = true
    and p.starts_at <= now()
    and (p.ends_at is null or p.ends_at > now())
  limit 1
$$;

revoke all on function public.get_public_promo_code(text) from public;
grant execute on function public.get_public_promo_code(text) to anon, authenticated;

create or replace function public.create_customer_order(
  p_items jsonb,
  p_fulfillment_type text,
  p_delivery_zone_id uuid default null,
  p_delivery_address text default null,
  p_delivery_landmark text default '',
  p_customer_name text default null,
  p_customer_phone text default null,
  p_customer_notes text default '',
  p_promo_code text default null
)
returns table (id uuid, order_number text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_customer_id uuid := auth.uid();
  v_customer_name text := btrim(coalesce(p_customer_name, ''));
  v_customer_phone text := btrim(coalesce(p_customer_phone, ''));
  v_fulfillment_type text := btrim(coalesce(p_fulfillment_type, ''));
  v_payment_method text;
  v_delivery_fee integer := 0;
  v_minimum_order integer := 0;
  v_subtotal integer := 0;
  v_total integer;
  v_order_id uuid;
  v_order_number text;
  v_item jsonb;
  v_dish_id uuid;
  v_quantity integer;
  v_dish_name text;
  v_dish_price integer;
  v_dish_available boolean;
  v_dish_stock integer;
  v_promo_code text := upper(btrim(coalesce(p_promo_code, '')));
  v_promo_id uuid;
  v_promo_type text;
  v_promo_value integer;
  v_promo_minimum integer;
  v_promo_maximum integer;
  v_promo_limit integer;
  v_promo_uses integer;
  v_discount integer := 0;
  v_addon_id uuid;
  v_addon jsonb;
  v_addon_name text;
  v_addon_price integer;
  v_addons_total integer;
  v_addon_snapshot jsonb;
  v_validated_items jsonb := '[]'::jsonb;
begin
  if v_customer_id is null then
    raise exception 'Une connexion client est requise pour commander.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Le panier est invalide.';
  end if;
  if jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'Le panier doit contenir entre 1 et 30 produits.';
  end if;
  if v_customer_name !~ '^.{2,120}$' then
    raise exception 'Le nom du client doit contenir entre 2 et 120 caractères.';
  end if;
  if v_customer_phone !~ '^\+228[0-9]{8}$' then
    raise exception 'Le numéro de téléphone doit être au format +228 suivi de 8 chiffres.';
  end if;
  if v_fulfillment_type not in ('delivery', 'pickup') then
    raise exception 'Le mode de réception sélectionné est invalide.';
  end if;

  if char_length(coalesce(p_customer_notes, '')) > 500 then
    raise exception 'Les instructions ne peuvent pas dépasser 500 caractères.';
  end if;

  if v_fulfillment_type = 'delivery' then
    if p_delivery_zone_id is null or char_length(btrim(coalesce(p_delivery_address, ''))) < 3 then
      raise exception 'Choisissez une zone de livraison et renseignez une adresse précise.';
    end if;
    select z.delivery_fee, z.minimum_order
      into v_delivery_fee, v_minimum_order
      from public.delivery_zones as z
      where z.id = p_delivery_zone_id and z.active = true;
    if not found then
      raise exception 'Cette zone de livraison est indisponible.';
    end if;
    v_payment_method := 'cash_on_delivery';
  else
    if p_delivery_zone_id is not null then
      raise exception 'Aucune zone de livraison ne doit être sélectionnée pour un retrait.';
    end if;
    v_payment_method := 'pay_at_pickup';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if coalesce(v_item->>'dish_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(v_item->>'quantity', '') !~ '^[0-9]{1,2}$' then
      raise exception 'Un produit du panier est invalide.';
    end if;
    v_dish_id := (v_item->>'dish_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity not between 1 and 20 then
      raise exception 'La quantité d’un produit doit être comprise entre 1 et 20.';
    end if;

    select d.name, d.price, d.available, d.stock_quantity
      into v_dish_name, v_dish_price, v_dish_available, v_dish_stock
      from public.dishes as d
      where d.id = v_dish_id
      for update;
    if not found or not v_dish_available then
      raise exception 'Un produit du panier n’est plus disponible.';
    end if;
    if v_dish_stock is not null and v_quantity > v_dish_stock then
      raise exception 'Le stock disponible pour % est insuffisant.', v_dish_name;
    end if;
    if v_dish_stock is not null then
      update public.dishes
        set stock_quantity = stock_quantity - v_quantity
        where dishes.id = v_dish_id;
    end if;

    if v_item ? 'addon_ids' and coalesce(jsonb_typeof(v_item->'addon_ids'), 'array') <> 'array' then
      raise exception 'Les options sélectionnées pour un plat sont invalides.';
    end if;
    if jsonb_array_length(coalesce(v_item->'addon_ids', '[]'::jsonb)) > 6 then
      raise exception 'Un plat ne peut pas contenir plus de 6 suppléments.';
    end if;

    v_addons_total := 0;
    v_addon_snapshot := '[]'::jsonb;
    for v_addon in select value from jsonb_array_elements(coalesce(v_item->'addon_ids', '[]'::jsonb))
    loop
      if jsonb_typeof(v_addon) <> 'string' or v_addon #>> '{}' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        raise exception 'Un supplément sélectionné est invalide.';
      end if;
      v_addon_id := (v_addon #>> '{}')::uuid;
      select a.name, a.price_extra
        into v_addon_name, v_addon_price
        from public.dish_addons as a
        where a.id = v_addon_id and a.dish_id = v_dish_id and a.available = true
        for share;
      if not found then
        raise exception 'Un supplément sélectionné n’est plus disponible pour ce plat.';
      end if;
      v_addons_total := v_addons_total + v_addon_price;
      v_addon_snapshot := v_addon_snapshot || jsonb_build_array(jsonb_build_object(
        'id', v_addon_id,
        'name', v_addon_name,
        'price_extra', v_addon_price
      ));
    end loop;

    v_subtotal := v_subtotal + ((v_dish_price + v_addons_total) * v_quantity);
    v_validated_items := v_validated_items || jsonb_build_array(jsonb_build_object(
      'dish_id', v_dish_id,
      'dish_name', v_dish_name,
      'unit_price', v_dish_price,
      'quantity', v_quantity,
      'extras_total', v_addons_total,
      'addons', v_addon_snapshot
    ));
  end loop;

  if v_fulfillment_type = 'delivery' and v_subtotal < v_minimum_order then
    raise exception 'Le montant minimum pour cette zone est de % FCFA.', v_minimum_order;
  end if;

  if v_promo_code <> '' then
    select id, discount_type, discount_value, minimum_subtotal, maximum_discount, usage_limit, uses_count
      into v_promo_id, v_promo_type, v_promo_value, v_promo_minimum, v_promo_maximum, v_promo_limit, v_promo_uses
      from public.promo_codes
      where code = v_promo_code
        and active = true
        and starts_at <= now()
        and (ends_at is null or ends_at > now())
      for update;
    if not found then
      raise exception 'Ce code promotionnel est invalide ou expiré.';
    end if;
    if v_subtotal < v_promo_minimum then
      raise exception 'Le montant minimum pour ce code est de % FCFA.', v_promo_minimum;
    end if;
    if v_promo_limit is not null and v_promo_uses >= v_promo_limit then
      raise exception 'Ce code promotionnel a atteint sa limite d’utilisation.';
    end if;
    if v_promo_type = 'percentage' then
      v_discount := floor(v_subtotal::numeric * v_promo_value / 100)::integer;
    else
      v_discount := v_promo_value;
    end if;
    if v_promo_maximum is not null then
      v_discount := least(v_discount, v_promo_maximum);
    end if;
    v_discount := least(v_discount, v_subtotal);
  else
    v_promo_code := null;
  end if;

  if v_fulfillment_type = 'delivery' and not (
    select allow_cash_on_delivery from public.restaurant_settings where restaurant_settings.id = 1
  ) then
    raise exception 'Le paiement à la livraison est temporairement indisponible.';
  end if;
  if v_fulfillment_type = 'pickup' and not (
    select allow_pay_at_pickup from public.restaurant_settings where restaurant_settings.id = 1
  ) then
    raise exception 'Le paiement au retrait est temporairement indisponible.';
  end if;

  v_total := v_subtotal + v_delivery_fee - v_discount;
  v_order_number := 'MR-' || to_char(now() at time zone 'Africa/Lome', 'YYMMDD') || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));

  insert into public.orders (
    order_number, customer_id, customer_name, customer_phone, fulfillment_type,
    delivery_zone_id, delivery_city, delivery_neighborhood, delivery_address,
    delivery_landmark, payment_method, subtotal, delivery_fee, discount, promo_code, total, customer_notes
  )
  values (
    v_order_number, v_customer_id, v_customer_name, v_customer_phone, v_fulfillment_type,
    case when v_fulfillment_type = 'delivery' then p_delivery_zone_id else null end,
    case when v_fulfillment_type = 'delivery' then (select city from public.delivery_zones where delivery_zones.id = p_delivery_zone_id) else null end,
    case when v_fulfillment_type = 'delivery' then (select neighborhood from public.delivery_zones where delivery_zones.id = p_delivery_zone_id) else null end,
    case when v_fulfillment_type = 'delivery' then btrim(p_delivery_address) else null end,
    case when v_fulfillment_type = 'delivery' then btrim(coalesce(p_delivery_landmark, '')) else '' end,
    v_payment_method, v_subtotal, v_delivery_fee, v_discount, v_promo_code, v_total, btrim(coalesce(p_customer_notes, ''))
  )
  returning orders.id into v_order_id;

  if v_promo_id is not null then
    update public.promo_codes set uses_count = uses_count + 1 where id = v_promo_id;
  end if;

  for v_item in select value from jsonb_array_elements(v_validated_items)
  loop
    v_dish_id := (v_item->>'dish_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    v_dish_name := v_item->>'dish_name';
    v_dish_price := (v_item->>'unit_price')::integer;
    v_addons_total := (v_item->>'extras_total')::integer;
    insert into public.order_items (order_id, dish_id, dish_name, unit_price, extras_total, addon_snapshot, quantity, line_total)
    values (
      v_order_id,
      v_dish_id,
      v_dish_name,
      v_dish_price,
      v_addons_total,
      v_item->'addons',
      v_quantity,
      (v_dish_price + v_addons_total) * v_quantity
    );
  end loop;

  return query select v_order_id, v_order_number;
end;
$$;

create or replace function public.restore_cancelled_order_stock()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.dishes as d
      set stock_quantity = d.stock_quantity + oi.quantity
      from public.order_items as oi
      where oi.order_id = new.id
        and oi.dish_id = d.id
        and d.stock_quantity is not null;
  end if;
  return new;
end;
$$;

create trigger restore_stock_after_order_cancellation
  after update of status on public.orders
  for each row execute function public.restore_cancelled_order_stock();

alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.dish_addons enable row level security;
alter table public.promo_codes enable row level security;
alter table public.customer_favorites enable row level security;
alter table public.customer_loyalty_transactions enable row level security;
alter table public.customer_notifications enable row level security;

create policy "Customers read own profile" on public.customer_profiles
  for select to authenticated using (user_id = auth.uid());
create policy "Customers update own profile" on public.customer_profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Admins read customer profiles" on public.customer_profiles
  for select to authenticated using (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

create policy "Customers manage own addresses" on public.customer_addresses
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Public can read active delivery zones" on public.delivery_zones
  for select to anon, authenticated using (active = true);
create policy "Admins manage delivery zones" on public.delivery_zones
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

create policy "Public can read available dish add-ons" on public.dish_addons
  for select to anon, authenticated using (available = true);
create policy "Admins manage dish add-ons" on public.dish_addons
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

create policy "Admins manage promotions" on public.promo_codes
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

create policy "Customers manage own favorites" on public.customer_favorites
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Customers read own loyalty history" on public.customer_loyalty_transactions
  for select to authenticated using (user_id = auth.uid());
create policy "Admins read loyalty history" on public.customer_loyalty_transactions
  for select to authenticated using (exists (select 1 from public.admin_profiles where user_id = auth.uid()));
create policy "Customers read own notifications" on public.customer_notifications
  for select to authenticated using (user_id = auth.uid());
create policy "Customers mark own notifications read" on public.customer_notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke update on public.customer_notifications from authenticated;
grant update (read_at) on public.customer_notifications to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'customer_notifications'
    ) then
    alter publication supabase_realtime add table public.customer_notifications;
  end if;
end
$$;

create or replace function public.notify_customer_order_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_title text;
  v_message text;
begin
  if tg_op = 'INSERT' then
    v_title := 'Commande reçue';
    v_message := 'Votre commande ' || new.order_number || ' a bien été enregistrée.';
  elsif new.status is distinct from old.status then
    v_title := case new.status
      when 'confirmed' then 'Commande confirmée'
      when 'preparing' then 'Commande en préparation'
      when 'ready' then 'Commande prête'
      when 'out_for_delivery' then 'Commande en livraison'
      when 'delivered' then 'Commande terminée'
      when 'cancelled' then 'Commande annulée'
      else 'Mise à jour de la commande'
    end;
    v_message := 'Le statut de votre commande ' || new.order_number || ' a changé : ' || v_title || '.';
  else
    return new;
  end if;

  insert into public.customer_notifications (user_id, order_id, title, message)
  values (new.customer_id, new.id, v_title, v_message);
  return new;
end;
$$;

create trigger notify_customer_on_order_insert
  after insert on public.orders
  for each row execute function public.notify_customer_order_status();
create trigger notify_customer_on_order_status_change
  after update of status on public.orders
  for each row execute function public.notify_customer_order_status();

create or replace function public.award_loyalty_points_for_completed_order()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'delivered' and old.status is distinct from 'delivered' then
    if new.payment_method in ('cash_on_delivery', 'pay_at_pickup') and new.payment_status <> 'paid' then
      update public.orders set payment_status = 'paid' where id = new.id;
    end if;
    insert into public.customer_loyalty_transactions (user_id, order_id, points, reason)
    values (new.customer_id, new.id, greatest(1, floor(new.total / 1000.0)::integer), 'Commande terminée')
    on conflict (order_id) do nothing;
  end if;
  return new;
end;
$$;

create trigger award_loyalty_points_after_order_completion
  after update of status on public.orders
  for each row execute function public.award_loyalty_points_for_completed_order();

create policy "Customers read own orders" on public.orders
  for select to authenticated using (customer_id = auth.uid());
create policy "Admins read and update orders" on public.orders
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

create policy "Customers read own order items" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders where orders.id = order_items.order_id and orders.customer_id = auth.uid()));
create policy "Admins read order items" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

revoke all on function public.create_customer_order(jsonb, text, uuid, text, text, text, text, text, text) from public;
grant execute on function public.create_customer_order(jsonb, text, uuid, text, text, text, text, text, text) to authenticated;

create or replace function public.get_admin_dashboard_summary()
returns table (
  revenue_today bigint,
  revenue_month bigint,
  orders_today bigint,
  pending_orders bigint,
  completed_orders bigint,
  cancelled_orders bigint,
  customer_count bigint
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from public.admin_profiles where user_id = auth.uid()) then
    raise exception 'Accès administrateur requis.';
  end if;

  return query
  select
    coalesce(sum(o.total) filter (
      where o.payment_status = 'paid'
        and (o.created_at at time zone 'Africa/Lome')::date = (now() at time zone 'Africa/Lome')::date
    ), 0)::bigint,
    coalesce(sum(o.total) filter (
      where o.payment_status = 'paid'
        and date_trunc('month', o.created_at at time zone 'Africa/Lome') = date_trunc('month', now() at time zone 'Africa/Lome')
    ), 0)::bigint,
    count(*) filter (
      where (o.created_at at time zone 'Africa/Lome')::date = (now() at time zone 'Africa/Lome')::date
    )::bigint,
    count(*) filter (where o.status in ('received', 'confirmed', 'preparing', 'ready', 'out_for_delivery'))::bigint,
    count(*) filter (where o.status = 'delivered')::bigint,
    count(*) filter (where o.status = 'cancelled')::bigint,
    (select count(*) from public.customer_profiles)::bigint
  from public.orders as o;
end;
$$;

revoke all on function public.get_admin_dashboard_summary() from public;
grant execute on function public.get_admin_dashboard_summary() to authenticated;

create or replace function public.create_customer_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.customer_profiles (user_id, first_name, last_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_customer_profile
  after insert on auth.users
  for each row execute function public.create_customer_profile();

insert into public.customer_profiles (user_id, first_name, last_name, phone)
select
  id,
  coalesce(raw_user_meta_data->>'first_name', ''),
  coalesce(raw_user_meta_data->>'last_name', ''),
  coalesce(raw_user_meta_data->>'phone', '')
from auth.users
on conflict (user_id) do nothing;
