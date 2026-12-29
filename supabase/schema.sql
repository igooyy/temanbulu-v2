-- ============================================================================
-- Temanbulu — Skema Database & Keamanan Supabase
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor.
-- Prinsip:
--   1. Pengunjung anonim TIDAK PERNAH bisa membaca kolom PIN / moderasi.
--   2. Pengunjung anonim TIDAK BISA insert/update/delete langsung ke tabel.
--   3. Semua penulisan/perubahan/penghapusan lewat fungsi RPC SECURITY DEFINER.
--   4. PIN di-hash dengan bcrypt (pgcrypto) + lockout 15 menit setelah 5x salah.
--   5. Auto-hide postingan setelah 3 kali laporan.
-- ============================================================================

-- a) Extension & Tabel
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  animal_type text not null check (animal_type in ('kucing', 'anjing')),
  status text not null check (status in ('adopt', 'foster', 'darurat', 'adopted')),
  city text not null check (char_length(btrim(city)) between 2 and 60),
  location_detail text not null check (char_length(btrim(location_detail)) between 3 and 200),
  gmaps_url text null check (
    gmaps_url is null
    or gmaps_url ~* '^https://((www\.)?google\.com/maps([/?#]|$)|maps\.google\.com([/?#]|$)|maps\.app\.goo\.gl/[^\s?#]+|goo\.gl/maps/[^\s?#]+)'
  ),
  whatsapp text not null check (whatsapp ~ '^628[0-9]{7,12}$'),
  description text null check (description is null or char_length(description) <= 600),
  image_urls text[] not null check (
    array_length(image_urls, 1) between 1 and 3
  ),
  pin_hash text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz null,
  report_count int not null default 0,
  is_hidden boolean not null default false
);

-- Index untuk performa query filter & urutan terbaru
create index if not exists posts_created_at_desc_idx on public.posts (created_at desc);
create index if not exists posts_city_lower_idx on public.posts (lower(city));
create index if not exists posts_animal_status_idx on public.posts (animal_type, status);

-- b) Row Level Security (RLS) & Hak Akses Kolom
alter table public.posts enable row level security;

revoke all on table public.posts from public, anon, authenticated;

-- Berikan hak SELECT hanya pada kolom publik (pin_hash, failed_attempts,
-- locked_until, report_count, is_hidden TIDAK BOLEH bisa dibaca klien).
grant select (
  id,
  created_at,
  animal_type,
  status,
  city,
  location_detail,
  gmaps_url,
  whatsapp,
  description,
  image_urls
) on table public.posts to anon, authenticated;

-- Hanya tampilkan baris yang tidak disembunyikan
drop policy if exists "Public can view visible posts" on public.posts;
create policy "Public can view visible posts"
  on public.posts
  for select
  to anon, authenticated
  using (is_hidden = false);

-- Sengaja TIDAK ADA policy INSERT, UPDATE, atau DELETE untuk anon/authenticated.

-- c) Fungsi RPC (SECURITY DEFINER + search_path terkunci)

-- Fungsi internal verifikasi PIN (tidak boleh dipanggil langsung oleh klien)
create or replace function public._check_pin(p_id uuid, p_pin text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_row public.posts%rowtype;
  v_attempts int;
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    return 'wrong_pin';
  end if;

  select *
    into v_row
    from public.posts
   where id = p_id
   for update;

  if not found then
    return 'not_found';
  end if;

  if v_row.locked_until is not null and v_row.locked_until > now() then
    return 'locked';
  end if;

  if v_row.pin_hash = crypt(p_pin, v_row.pin_hash) then
    update public.posts
       set failed_attempts = 0,
           locked_until = null
     where id = p_id;
    return 'ok';
  end if;

  -- JANGAN pakai RAISE EXCEPTION di sini agar UPDATE failed_attempts tidak di-rollback
  v_attempts := v_row.failed_attempts + 1;

  if v_attempts >= 5 then
    update public.posts
       set failed_attempts = 0,
           locked_until = now() + interval '15 minutes'
     where id = p_id;
    return 'locked';
  end if;

  update public.posts
     set failed_attempts = v_attempts
   where id = p_id;

  return 'wrong_pin';
end;
$$;

revoke all on function public._check_pin(uuid, text) from public, anon, authenticated;

-- 1. Buat postingan baru
create or replace function public.create_post(
  p_animal_type text,
  p_status text,
  p_city text,
  p_location_detail text,
  p_gmaps_url text,
  p_whatsapp text,
  p_description text,
  p_image_urls text[],
  p_pin text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_url text;
  v_gmaps text;
  v_desc text;
  v_city text;
  v_loc text;
  v_wa text;
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN harus terdiri dari 4 angka.';
  end if;

  if p_animal_type not in ('kucing', 'anjing') then
    raise exception 'Jenis hewan tidak valid.';
  end if;

  if p_status not in ('adopt', 'foster', 'darurat') then
    raise exception 'Status awal postingan tidak valid.';
  end if;

  v_city := btrim(coalesce(p_city, ''));
  if char_length(v_city) not between 2 and 60 then
    raise exception 'Nama kota harus antara 2 sampai 60 karakter.';
  end if;

  v_loc := btrim(coalesce(p_location_detail, ''));
  if char_length(v_loc) not between 3 and 200 then
    raise exception 'Detail lokasi harus antara 3 sampai 200 karakter.';
  end if;

  v_wa := btrim(coalesce(p_whatsapp, ''));
  if v_wa !~ '^628[0-9]{7,12}$' then
    raise exception 'Nomor WhatsApp harus berformat 628xxxxxxxxxx.';
  end if;

  v_gmaps := nullif(btrim(coalesce(p_gmaps_url, '')), '');
  if v_gmaps is not null and v_gmaps !~* '^https://((www\.)?google\.com/maps([/?#]|$)|maps\.google\.com([/?#]|$)|maps\.app\.goo\.gl/[^\s?#]+|goo\.gl/maps/[^\s?#]+)' then
    raise exception 'Tautan Google Maps tidak valid.';
  end if;

  v_desc := nullif(btrim(coalesce(p_description, '')), '');
  if v_desc is not null and char_length(v_desc) > 600 then
    raise exception 'Catatan kondisi maksimal 600 karakter.';
  end if;

  if p_image_urls is null or array_length(p_image_urls, 1) is null or array_length(p_image_urls, 1) not between 1 and 3 then
    raise exception 'Wajib menyertakan 1 sampai 3 foto.';
  end if;

  foreach v_url in array p_image_urls loop
    if v_url is null
       or v_url !~ '^https://'
       or position('/storage/v1/object/public/pet-images/' in v_url) = 0
       or position('..' in v_url) > 0
       or v_url ~ '\s' then
      raise exception 'URL gambar tidak valid atau bukan dari bucket pet-images.';
    end if;
  end loop;

  insert into public.posts (
    animal_type,
    status,
    city,
    location_detail,
    gmaps_url,
    whatsapp,
    description,
    image_urls,
    pin_hash
  ) values (
    p_animal_type,
    p_status,
    v_city,
    v_loc,
    v_gmaps,
    v_wa,
    v_desc,
    p_image_urls,
    crypt(p_pin, gen_salt('bf'))
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- 2. Tandai postingan sebagai sudah teradopsi
create or replace function public.mark_adopted(p_id uuid, p_pin text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_result text;
begin
  v_result := public._check_pin(p_id, p_pin);

  if v_result = 'ok' then
    update public.posts
       set status = 'adopted'
     where id = p_id;
  end if;

  return v_result;
end;
$$;

-- 3. Hapus postingan
create or replace function public.delete_post(p_id uuid, p_pin text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_result text;
begin
  v_result := public._check_pin(p_id, p_pin);

  if v_result = 'ok' then
    delete from public.posts
     where id = p_id;
  end if;

  return v_result;
end;
$$;

-- 4. Laporkan postingan (sembunyikan otomatis pada laporan ke-3)
create or replace function public.report_post(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  update public.posts
     set report_count = report_count + 1,
         is_hidden = case when report_count + 1 >= 3 then true else is_hidden end
   where id = p_id
     and is_hidden = false;
end;
$$;

-- Cabut execute dari PUBLIC lalu berikan hanya ke anon & authenticated untuk 4 RPC publik
revoke all on function public.create_post(text, text, text, text, text, text, text, text[], text) from public;
grant execute on function public.create_post(text, text, text, text, text, text, text, text[], text) to anon, authenticated;

revoke all on function public.mark_adopted(uuid, text) from public;
grant execute on function public.mark_adopted(uuid, text) to anon, authenticated;

revoke all on function public.delete_post(uuid, text) from public;
grant execute on function public.delete_post(uuid, text) to anon, authenticated;

revoke all on function public.report_post(uuid) from public;
grant execute on function public.report_post(uuid) to anon, authenticated;

-- d) Storage Bucket & Policy
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pet-images',
  'pet-images',
  true,
  409600,
  array['image/webp', 'image/jpeg']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Hanya izinkan INSERT ke bucket 'pet-images'.
-- Sengaja TIDAK membuat policy SELECT (URL publik tetap bisa dibuka langsung,
-- tetapi isi bucket tidak bisa di-list oleh klien anonim).
-- Sengaja TIDAK membuat policy UPDATE atau DELETE.
drop policy if exists "Anon can upload pet images" on storage.objects;
create policy "Anon can upload pet images"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'pet-images');

-- CATATAN PEMELIHARAAN:
-- File gambar yang sudah tidak terpakai (misalnya setelah postingan dihapus atau
-- unggahan gagal di tengah proses) TIDAK otomatis terhapus dari Storage.
-- Bersihkan secara berkala secara manual melalui Supabase Dashboard atau
-- jadwalkan Supabase Edge Function (cron) yang membandingkan daftar objek
-- pada bucket 'pet-images' terhadap kolom image_urls di tabel public.posts.
