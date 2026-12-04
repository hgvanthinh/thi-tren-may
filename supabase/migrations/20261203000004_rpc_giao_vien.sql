-- Hàm của giáo viên (vai authenticated). Hàm ghi dùng security definer nhưng tự kiểm chủ sở hữu ở dòng đầu.

-- Bản tóm tắt phòng thi (giáo viên hỏi ~10 giây/lần). Chạy với quyền người gọi: RLS lọc dữ liệu của mình.
create function public.tom_tat_ca(p_ca uuid) returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_ca public.sessions;
begin
  select * into v_ca from public.sessions where id = p_ca;
  if not found then
    raise exception 'KHONG_CO';
  end if;
  return jsonb_build_object(
    'gio_may_chu', now(),
    'han_nop', v_ca.han_nop,
    'trang_thai_ca', v_ca.trang_thai,
    'ma_phong', v_ca.ma_phong,
    'ten', v_ca.ten,
    'cai_dat', v_ca.cai_dat,
    'so_cau', (select count(*) from jsonb_object_keys((select ds_cau from public.exam_snapshots where id = v_ca.snapshot_id))),
    'hoc_sinh', coalesce((
      select jsonb_agg(jsonb_build_object(
        'hoc_sinh_id', st.id,
        'ho_ten', st.ho_ten,
        'bai_id', a.id,
        'trang_thai', coalesce(a.trang_thai, 'chua_vao'),
        'so_cau', coalesce((select count(*) from jsonb_object_keys(a.bai_lam)), 0),
        'roi_man_hinh', coalesce(a.roi_man_hinh, 0),
        'sai_ma', coalesce(a.sai_ma, 0),
        'mat_ket_noi', a.trang_thai = 'dang_lam' and a.lan_cuoi < now() - interval '60 seconds',
        'cho_may_gui', coalesce(a.chot_boi_gv, false),
        'nop_luc', a.nop_luc,
        'bien_nhan', a.bien_nhan,
        'diem', case when a.cham_luc is not null then a.diem end,
        'diem_toi_da', case when a.cham_luc is not null then a.diem_toi_da end,
        'da_cham', a.cham_luc is not null
      ) order by st.ho_ten)
      from public.students st
      left join public.attempts a on a.student_id = st.id and a.session_id = v_ca.id
      where st.class_id = v_ca.class_id
    ), '[]'::jsonb)
  );
end $$;

-- Mở khoá (sai mã 5 lần, rời màn hình quá mức). p_doi_may: cho học sinh vào lại trên máy khác.
create function public.mo_khoa(p_bai uuid, p_doi_may boolean default false) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_bai public.attempts;
begin
  select * into v_bai from public.attempts where id = p_bai and teacher_id = public.gv() for update;
  if not found then
    raise exception 'KHONG_CO';
  end if;
  if v_bai.trang_thai = 'da_nop' then
    raise exception 'DA_NOP';
  end if;
  update public.attempts
    set trang_thai = case when p_doi_may or may is null then 'chua_vao' else 'dang_lam' end,
        sai_ma = 0,
        roi_man_hinh = 0,
        may = case when p_doi_may then null else may end,
        the_ve = case when p_doi_may then the_ve + 1 else the_ve end
    where id = p_bai;
  insert into public.attempt_events (attempt_id, session_id, teacher_id, loai, du_lieu)
    values (p_bai, v_bai.session_id, v_bai.teacher_id, 'mo_khoa', jsonb_build_object('doi_may', p_doi_may));
end $$;

-- Kết thúc ca: chốt mọi bài đang làm bằng lần lưu gần nhất. Máy chưa gửi gói cuối được gửi thêm trong ân hạn.
create function public.ket_thuc_ca(p_ca uuid) returns int
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_ca public.sessions;
  v_so int;
begin
  select * into v_ca from public.sessions where id = p_ca and teacher_id = public.gv() for update;
  if not found then
    raise exception 'KHONG_CO';
  end if;
  if v_ca.trang_thai = 'ket_thuc' then
    return 0;
  end if;
  update public.sessions set trang_thai = 'ket_thuc', han_nop = least(han_nop, now()) where id = p_ca;
  with chot as (
    update public.attempts
      set trang_thai = 'da_nop', chot_boi_gv = true, nop_luc = now(),
          bien_nhan = 'BN-' || v_ca.ma_phong || '-' || upper(encode(extensions.gen_random_bytes(3), 'hex'))
      -- Mọi bài đã từng vào (kể cả bài đang chờ đổi máy); lượt vào đang chạy đã được khoá dòng ca ở trên chặn.
      where session_id = p_ca and trang_thai <> 'da_nop' and vao_luc is not null
      returning id
  )
  select count(*) into v_so from chot;
  insert into public.attempt_events (attempt_id, session_id, teacher_id, loai)
    select id, p_ca, v_ca.teacher_id, 'ket_thuc_ca' from public.attempts where session_id = p_ca and chot_boi_gv;
  return v_so;
end $$;

-- Thêm cách viết được chấp nhận cho một câu (trigger ở migration hàng đợi chấm đưa bài của ca về chấm lại).
create function public.them_dap_an(p_ca uuid, p_cau text, p_dap_an text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_ca public.sessions;
begin
  select * into v_ca from public.sessions where id = p_ca and teacher_id = public.gv();
  if not found then
    raise exception 'KHONG_CO';
  end if;
  if not exists (select 1 from public.exam_snapshots where id = v_ca.snapshot_id and ds_cau ? p_cau)
     or p_dap_an is null or length(btrim(p_dap_an)) not between 1 and 100 then
    raise exception 'DU_LIEU_SAI';
  end if;
  insert into public.accepted_answers (session_id, teacher_id, cau_id, dap_an)
    values (p_ca, v_ca.teacher_id, p_cau, btrim(p_dap_an))
    on conflict (session_id, cau_id, dap_an) do nothing;
end $$;

revoke execute on function public.tom_tat_ca(uuid), public.mo_khoa(uuid, boolean), public.ket_thuc_ca(uuid),
  public.them_dap_an(uuid, text, text) from public, anon;
grant execute on function public.tom_tat_ca(uuid), public.mo_khoa(uuid, boolean), public.ket_thuc_ca(uuid),
  public.them_dap_an(uuid, text, text) to authenticated, service_role;
