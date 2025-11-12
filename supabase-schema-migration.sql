alter table links add column if not exists max_uses integer;
alter table links add column if not exists expires_at timestamp with time zone;
alter table links add column if not exists is_active boolean default true;
alter table links add column if not exists custom_alias text unique;
alter table links add column if not exists description text;
alter table links add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now());

create index if not exists idx_links_custom_alias on links(custom_alias);
create index if not exists idx_links_expires_at on links(expires_at);

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create trigger update_links_updated_at before update on links
for each row execute function update_updated_at_column();

