-- Hàng đợi chấm (ARCHITECTURE 7.4): bài đã nộp chưa chấm. Máy chấm nhận mẻ bằng cách đóng dấu dang_cham_luc,
-- ghi điểm chỉ khi dấu còn nguyên (bài bị đưa về chấm lại giữa chừng thì kết quả cũ bị bỏ).

create function public.lay_me_cham(p_ca uuid default null, p_so int default 200) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_bai jsonb;
  v_dap_an jsonb;
begin
  with chon as (
    select a.id from public.attempts a
    where a.trang_thai = 'da_nop' and a.cham_luc is null
      and (p_ca is null or a.session_id = p_ca)
      and (a.dang_cham_luc is null or a.dang_cham_luc < now() - interval '2 minutes')
    order by a.nop_luc
    limit least(greatest(p_so, 1), 500)
    for update skip locked
  ), nhan as (
    update public.attempts a set dang_cham_luc = clock_timestamp()
    from chon where a.id = chon.id
    returning a.id, a.session_id, a.bai_lam, a.dang_cham_luc
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'ca', session_id, 'bai_lam', bai_lam, 'the', dang_cham_luc)), '[]'::jsonb)
  into v_bai from nhan;

  select coalesce(jsonb_object_agg(s.id, jsonb_build_object(
      'dap_an', sn.ban_dap_an,
      'chap_nhan', coalesce((
        select jsonb_object_agg(x.cau_id, x.ds) from (
          select cau_id, jsonb_agg(dap_an) ds from public.accepted_answers where session_id = s.id group by cau_id
        ) x), '{}'::jsonb)
    )), '{}'::jsonb)
  into v_dap_an
  from public.sessions s join public.exam_snapshots sn on sn.id = s.snapshot_id
  where s.id in (select (b ->> 'ca')::uuid from jsonb_array_elements(v_bai) b);

  return jsonb_build_object('bai', v_bai, 'dap_an', v_dap_an);
end $$;

-- p_kq: [{id, the, diem, diem_toi_da, chi_tiet}]
create function public.ghi_diem(p_kq jsonb) returns int
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_so int;
begin
  with kq as (
    select (k ->> 'id')::uuid id, (k ->> 'the')::timestamptz the, (k ->> 'diem')::numeric diem,
           (k ->> 'diem_toi_da')::numeric diem_toi_da, k -> 'chi_tiet' chi_tiet
    from jsonb_array_elements(p_kq) k
  ), ghi as (
    update public.attempts a
      set diem = kq.diem, diem_toi_da = kq.diem_toi_da, chi_tiet = kq.chi_tiet,
          cham_luc = now(), dang_cham_luc = null
      from kq
      where a.id = kq.id and a.dang_cham_luc = kq.the and a.trang_thai = 'da_nop'
      returning a.id
  )
  select count(*) into v_so from ghi;
  return v_so;
end $$;

-- Thêm cách viết được chấp nhận → đưa mọi bài đã nộp của ca về hàng đợi để chấm lại (FR-032).
create function private.cham_lai_ca() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.attempts set cham_luc = null, dang_cham_luc = null, diem = null, diem_toi_da = null, chi_tiet = null
    where session_id = coalesce(new.session_id, old.session_id) and trang_thai = 'da_nop';
  return null;
end $$;
create trigger cham_lai after insert or delete on public.accepted_answers
  for each row execute function private.cham_lai_ca();

revoke execute on function public.lay_me_cham(uuid, int), public.ghi_diem(jsonb) from public, anon, authenticated;
grant execute on function public.lay_me_cham(uuid, int), public.ghi_diem(jsonb) to service_role;
revoke execute on function private.cham_lai_ca() from public, anon, authenticated;
