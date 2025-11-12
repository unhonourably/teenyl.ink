create table links (
  id uuid default gen_random_uuid() primary key,
  original_url text not null,
  short_code text not null unique,
  user_id uuid references auth.users(id) on delete cascade,
  clicks integer default 0,
  max_uses integer,
  expires_at timestamp with time zone,
  is_active boolean default true,
  custom_alias text unique,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index idx_links_short_code on links(short_code);
create index idx_links_custom_alias on links(custom_alias);
create index idx_links_user_id on links(user_id);
create index idx_links_created_at on links(created_at desc);
create index idx_links_expires_at on links(expires_at);

alter table links enable row level security;

create policy "Users can view their own links"
  on links for select
  using (auth.uid() = user_id);

create policy "Users can insert their own links"
  on links for insert
  with check (auth.uid() = user_id or user_id is null);

create policy "Users can update their own links"
  on links for update
  using (auth.uid() = user_id);

create policy "Users can delete their own links"
  on links for delete
  using (auth.uid() = user_id);

create policy "Anyone can read links for redirection"
  on links for select
  using (true);

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create trigger update_links_updated_at before update on links
for each row execute function update_updated_at_column();

