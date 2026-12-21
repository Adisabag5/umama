-- Umama · restoring a cancelled order respects the portion limits.
-- Run once in Supabase → SQL Editor, after 0003_admin.sql. Backward-compatible:
-- it only adds a check, so the app before and after this change keeps working.
--
-- A cancelled order frees its portions, and other clients may take them. Before
-- this, setting the order back to any other status put its portions back on
-- top (10 ordered, 4 cancelled, 4 re-ordered, restore → 14 of 10).
--
-- Now any change from 'cancelled' to another status — from the admin page or
-- any other path — first locks the menu (the same lock place_order() takes,
-- so the two run one at a time) and checks every limited dish in the order
-- still fits. If one doesn't, the change is refused with 'sold_out' and the
-- order stays cancelled.

create function orders_restore_within_limits()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    -- Wait for any order being placed on this menu; the checks below then
    -- see it (each statement here reads the latest committed data).
    perform 1 from menus where id = new.menu_id for update;

    if exists (
      select 1
      from order_items oi
      join menu_items mi on mi.menu_id = new.menu_id and mi.dish_id = oi.dish_id
      where oi.order_id = new.id
        and mi.portion_limit is not null
        and oi.quantity + coalesce((
              select sum(other.quantity)
              from order_items other
              join orders o on o.id = other.order_id
              where o.menu_id = new.menu_id
                and other.dish_id = oi.dish_id
                and o.status <> 'cancelled'
                and o.id <> new.id
            ), 0) > mi.portion_limit
    ) then
      raise exception 'sold_out';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function orders_restore_within_limits() from public, anon, authenticated;

create trigger orders_restore_within_limits
  before update of status on orders
  for each row
  execute function orders_restore_within_limits();
