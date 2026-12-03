-- Kiểm bảo mật tự động (ARCHITECTURE 10.4 mục 1): trả về danh sách vi phạm, rỗng là đạt.
-- Chạy trong test PGlite và trên project thật (tests/bao-mat, khoá service_role).
create function public.kiem_bao_mat() returns jsonb
language sql stable security definer set search_path = ''
as $$
  with bang as (
    select c.oid, n.nspname || '.' || c.relname ten, c.relrowsecurity rls
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('public', 'private') and c.relkind in ('r', 'p')
  ), ham as (
    select p.oid, n.nspname || '.' || p.proname ten, p.proname
    from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
  ), loi (v) as (
    select 'bang_chua_bat_rls: ' || ten from bang where not rls
    union all
    select 'anon_co_quyen_bang: ' || ten from bang
      where has_table_privilege('anon', oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
    union all
    select 'anon_goi_duoc_ham: ' || ten from ham
      where has_function_privilege('anon', oid, 'EXECUTE') and ten not in ('public.luu_bai', 'public.nop_bai')
    union all
    select 'authenticated_goi_duoc_ham: ' || ten from ham
      where has_function_privilege('authenticated', oid, 'EXECUTE')
        and ten not in ('public.gv', 'public.tom_tat_ca', 'public.mo_khoa', 'public.ket_thuc_ca', 'public.them_dap_an')
  )
  select coalesce(jsonb_agg(v order by v), '[]'::jsonb) from loi
$$;
revoke execute on function public.kiem_bao_mat() from public, anon, authenticated;
grant execute on function public.kiem_bao_mat() to service_role;
