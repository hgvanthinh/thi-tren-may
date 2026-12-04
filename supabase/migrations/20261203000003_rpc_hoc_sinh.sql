-- Ba lệnh nóng của học sinh (ARCHITECTURE 7.2–7.4, specs/001/contracts/rpc.md + vao-phong.md).
-- Lỗi chỉ là mã ngắn. Mọi hàm: search_path rỗng, tham số hoá, không ghép chuỗi SQL.

-- Hằng số (bản sao của src/dung-chung/hang-so.ts; test đối chiếu).
create function private.so_lan_sai_ma() returns int language sql immutable as $$ select 5 $$;
create function private.an_han_nop() returns interval language sql immutable as $$ select interval '5 minutes' $$;
create function private.luu_moi_giay() returns int language sql immutable as $$ select 20 $$;

-- Vé = "<attempt_id>.<hết hạn, giây epoch>.<mã máy>.<đời vé>.<HMAC-SHA256 hex>". Bí mật không rời CSDL.
-- Vé gắn với máy và đời vé: giáo viên cho đổi máy thì đời vé tăng, mọi vé cũ hết dùng được.
create function private.ky_ve(p_bai uuid, p_het_han bigint, p_may text, p_the int) returns text
language sql stable security definer set search_path = ''
as $$
  select p_bai::text || '.' || p_het_han::text || '.' || p_may || '.' || p_the::text || '.' ||
    encode(extensions.hmac(p_bai::text || '.' || p_het_han::text || '.' || p_may || '.' || p_the::text,
      (select gia_tri from private.bi_mat where ten = 'ky_ve'), 'sha256'), 'hex')
$$;

-- Kiểm vé rồi KHOÁ dòng bài và kiểm máy + đời vé trên chính dòng đã khoá (không để lọt khi đang đổi máy).
create function private.kiem_ve(p_ve text) returns public.attempts
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_phan text[];
  v_bai public.attempts;
begin
  v_phan := string_to_array(coalesce(p_ve, ''), '.');
  if array_length(v_phan, 1) is distinct from 5
     or v_phan[1] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or v_phan[2] !~ '^[0-9]{1,12}$'
     or v_phan[3] !~ '^[0-9a-f-]{36}$'
     or v_phan[4] !~ '^[0-9]{1,9}$' then
    raise exception 'VE_SAI';
  end if;
  if private.ky_ve(v_phan[1]::uuid, v_phan[2]::bigint, v_phan[3], v_phan[4]::int) <> p_ve then
    raise exception 'VE_SAI';
  end if;
  if v_phan[2]::bigint < extract(epoch from now()) then
    raise exception 'VE_HET_HAN';
  end if;
  select * into v_bai from public.attempts
    where id = v_phan[1]::uuid and may = v_phan[3] and the_ve = v_phan[4]::int
    for update;
  if not found then
    raise exception 'MAY_KHAC';
  end if;
  return v_bai;
end $$;

-- Kiểm gói câu trả lời: object ≤ 64 KB, ≤ 200 câu, mỗi khoá là câu có trong đề, đúng dạng câu, mỗi câu ≤ 2 KB.
-- Kiểm sâu theo khuôn dạng câu làm lúc chấm (sai khuôn → 0 điểm).
create function private.kiem_goi(p_doi jsonb, p_ds_cau jsonb) returns void
language plpgsql immutable set search_path = ''
as $$
declare
  v_khoa text;
  v_gia_tri jsonb;
begin
  if p_doi is null or jsonb_typeof(p_doi) <> 'object' or octet_length(p_doi::text) > 65536 then
    raise exception 'GOI_SAI';
  end if;
  if (select count(*) from jsonb_object_keys(p_doi)) > 200 then
    raise exception 'GOI_SAI';
  end if;
  for v_khoa, v_gia_tri in select * from jsonb_each(p_doi) loop
    if not (p_ds_cau ? v_khoa)
       or jsonb_typeof(v_gia_tri) <> 'object'
       or v_gia_tri ->> 'type' is distinct from p_ds_cau ->> v_khoa
       or not (v_gia_tri ? 'a')
       or octet_length(v_gia_tri::text) > 2048 then
      raise exception 'GOI_SAI';
    end if;
  end loop;
end $$;

-- Nội bộ (chỉ hàm edge vao-phong, khoá service_role): danh sách tên của ca đang mở.
create function public.ds_ten_phong(p_ma_phong text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ca public.sessions;
begin
  select * into v_ca from public.sessions where ma_phong = p_ma_phong and trang_thai = 'mo';
  if not found then
    return jsonb_build_object('loi', 'PHONG_KHONG_CO');
  end if;
  if now() > v_ca.han_nop + private.an_han_nop() then
    return jsonb_build_object('loi', 'HET_GIO');
  end if;
  return jsonb_build_object(
    'ten_ca', v_ca.ten,
    'thoi_luong_phut', v_ca.thoi_luong_phut,
    'hoc_sinh', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'ho_ten', st.ho_ten,
        'dang_thi', coalesce(a.may is not null and a.trang_thai in ('dang_lam', 'khoa', 'da_nop'), false)
      ) order by st.ho_ten)
      from public.students st
      left join public.attempts a on a.student_id = st.id and a.session_id = v_ca.id
      where st.class_id = v_ca.class_id
    ), '[]'::jsonb)
  );
end $$;

-- Nội bộ: vào phòng. Lỗi nghiệp vụ trả về {loi} (không raise) để số lần sai mã được lưu lại.
create function public.vao_phong_noi_bo(p_ma_phong text, p_hoc_sinh uuid, p_ma_ca_nhan text, p_may text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_ca public.sessions;
  v_hs public.students;
  v_bai public.attempts;
  v_de_url text;
begin
  if p_may is null or p_may !~ '^[0-9a-f-]{36}$' or p_ma_ca_nhan is null or p_ma_ca_nhan !~ '^[0-9]{4}$' then
    return jsonb_build_object('loi', 'DU_LIEU_SAI');
  end if;
  -- Khoá chia sẻ dòng ca: kết thúc ca (khoá ghi) phải chờ lượt vào này xong, và ngược lại.
  select * into v_ca from public.sessions where ma_phong = p_ma_phong and trang_thai = 'mo' for share;
  if not found then
    return jsonb_build_object('loi', 'PHONG_KHONG_CO');
  end if;
  if now() > v_ca.han_nop + private.an_han_nop() then
    return jsonb_build_object('loi', 'HET_GIO');
  end if;
  select * into v_hs from public.students where id = p_hoc_sinh and class_id = v_ca.class_id;
  if not found then
    return jsonb_build_object('loi', 'DU_LIEU_SAI');
  end if;

  insert into public.attempts (session_id, student_id, teacher_id)
  values (v_ca.id, v_hs.id, v_ca.teacher_id)
  on conflict (session_id, student_id) do nothing;
  select * into v_bai from public.attempts where session_id = v_ca.id and student_id = v_hs.id for update;

  -- Bài đang gắn máy khác: báo ngay, không thử mã (người lạ không khoá được bài đang làm, cũng không dò được mã).
  if v_bai.may is not null and v_bai.may <> p_may and v_bai.trang_thai <> 'da_nop' then
    insert into public.attempt_events (attempt_id, session_id, teacher_id, loai)
      values (v_bai.id, v_ca.id, v_ca.teacher_id, 'may_khac');
    return jsonb_build_object('loi', 'MAY_KHAC');
  end if;
  if v_bai.trang_thai = 'khoa' or v_bai.sai_ma >= private.so_lan_sai_ma() then
    return jsonb_build_object('loi', 'BI_KHOA');
  end if;
  if v_hs.ma_ca_nhan <> p_ma_ca_nhan then
    -- Bài đã nộp vẫn đếm sai mã (chặn dò mã) nhưng giữ nguyên trạng thái đã nộp.
    update public.attempts
      set sai_ma = sai_ma + 1,
          trang_thai = case when sai_ma + 1 >= private.so_lan_sai_ma() and trang_thai <> 'da_nop' then 'khoa' else trang_thai end
      where id = v_bai.id
      returning * into v_bai;
    insert into public.attempt_events (attempt_id, session_id, teacher_id, loai, du_lieu)
      values (v_bai.id, v_ca.id, v_ca.teacher_id, 'sai_ma', jsonb_build_object('lan', v_bai.sai_ma));
    if v_bai.sai_ma >= private.so_lan_sai_ma() then
      return jsonb_build_object('loi', 'BI_KHOA');
    end if;
    return jsonb_build_object('loi', 'SAI_MA', 'con_lai', private.so_lan_sai_ma() - v_bai.sai_ma);
  end if;
  -- Biên nhận chỉ trả sau khi đúng mã cá nhân.
  if v_bai.trang_thai = 'da_nop' then
    return jsonb_build_object('loi', 'DA_NOP', 'bien_nhan', v_bai.bien_nhan);
  end if;

  update public.attempts
    set may = p_may, trang_thai = 'dang_lam', sai_ma = 0,
        vao_luc = coalesce(vao_luc, now()), lan_cuoi = now()
    where id = v_bai.id
    returning * into v_bai;

  return jsonb_build_object(
    've', private.ky_ve(v_bai.id, extract(epoch from v_ca.han_nop + private.an_han_nop() + interval '1 hour')::bigint, p_may, v_bai.the_ve),
    'han_nop', v_ca.han_nop,
    'gio_may_chu', now(),
    'hat_giong', v_bai.hat_giong,
    'de_url', v_ca.de_url,
    'bai_lam', v_bai.bai_lam,
    'rev', v_bai.rev,
    'cai_dat', v_ca.cai_dat,
    'ho_ten', v_hs.ho_ten,
    'ma_phong', v_ca.ma_phong
  );
end $$;

-- Học sinh: lưu bài (gọi mỗi ~20 giây). Gói cũ/trùng (rev không lớn hơn) không ghi gì.
create function public.luu_bai(p_ve text, p_rev int, p_doi jsonb, p_su_viec jsonb default '[]'::jsonb) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_bai public.attempts;
  v_ca public.sessions;
  v_ds_cau jsonb;
  v_roi int := 0;
  v_ghi boolean := false;
  v_khoa_sau int;
  v_moi jsonb;
  v_su_viec_cu int;
begin
  v_bai := private.kiem_ve(p_ve);
  v_id := v_bai.id;
  v_su_viec_cu := v_bai.su_viec_rev;
  select * into v_ca from public.sessions where id = v_bai.session_id;
  if v_ca.trang_thai <> 'mo' then
    raise exception 'CA_DONG';
  end if;
  if now() > v_ca.han_nop + private.an_han_nop() then
    raise exception 'QUA_HAN';
  end if;
  if p_rev is null or p_rev < 0 or p_su_viec is null or jsonb_typeof(p_su_viec) <> 'array' or jsonb_array_length(p_su_viec) > 20 then
    raise exception 'GOI_SAI';
  end if;
  select ds_cau into v_ds_cau from public.exam_snapshots where id = v_ca.snapshot_id;
  perform private.kiem_goi(p_doi, v_ds_cau);

  update public.attempts
    set bai_lam = bai_lam || p_doi, rev = p_rev, lan_cuoi = now()
    where id = v_id and rev < p_rev and trang_thai = 'dang_lam'
    returning * into v_bai;
  v_ghi := found;

  if v_ghi then
    -- Mỗi sự việc mang rev lúc xảy ra; chỉ nhận sự việc có rev mới hơn lần đếm trước (gói sau gửi lại không đếm trùng).
    select coalesce(jsonb_agg(e), '[]'::jsonb) into v_moi
      from jsonb_array_elements(p_su_viec) e
      where e ->> 'loai' in ('roi_man_hinh', 'mat_mang', 'co_mang')
        and (case when e ->> 'rev' ~ '^[0-9]{1,9}$' then (e ->> 'rev')::int else p_rev end) between v_su_viec_cu + 1 and p_rev;
    insert into public.attempt_events (attempt_id, session_id, teacher_id, loai, du_lieu)
      select v_id, v_ca.id, v_ca.teacher_id, e ->> 'loai', jsonb_build_object('luc_may', left(e ->> 'luc', 40))
      from jsonb_array_elements(v_moi) e;
    select count(*) into v_roi from jsonb_array_elements(v_moi) e where e ->> 'loai' = 'roi_man_hinh';
    v_khoa_sau := coalesce((v_ca.cai_dat ->> 'khoa_sau')::int, 0);
    update public.attempts
      set su_viec_rev = p_rev,
          roi_man_hinh = roi_man_hinh + v_roi,
          trang_thai = case when v_khoa_sau > 0 and roi_man_hinh + v_roi >= v_khoa_sau then 'khoa' else trang_thai end
      where id = v_id
      returning * into v_bai;
    if v_bai.trang_thai = 'khoa' then
      insert into public.attempt_events (attempt_id, session_id, teacher_id, loai, du_lieu)
        values (v_id, v_ca.id, v_ca.teacher_id, 'khoa', jsonb_build_object('roi_man_hinh', v_bai.roi_man_hinh));
    end if;
  else
    update public.attempts set lan_cuoi = now() where id = v_id returning * into v_bai;
  end if;

  return jsonb_build_object(
    'gio_may_chu', now(),
    'han_nop', v_ca.han_nop,
    'cho_giay', private.luu_moi_giay(),
    'trang_thai', v_bai.trang_thai,
    'rev_may_chu', v_bai.rev
  );
end $$;

-- Học sinh: nộp bài. Gọi bao nhiêu lần cũng trả cùng biên nhận.
create function public.nop_bai(p_ve text, p_rev int, p_doi jsonb) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_bai public.attempts;
  v_ca public.sessions;
  v_ds_cau jsonb;
begin
  v_bai := private.kiem_ve(p_ve);
  v_id := v_bai.id;
  select * into v_ca from public.sessions where id = v_bai.session_id;
  if p_rev is null or p_rev < 0 then
    raise exception 'GOI_SAI';
  end if;
  select ds_cau into v_ds_cau from public.exam_snapshots where id = v_ca.snapshot_id;
  perform private.kiem_goi(p_doi, v_ds_cau);

  if v_bai.trang_thai = 'da_nop' then
    -- Bài đã bị chốt khi giáo viên kết thúc ca: nhận gói cuối của máy (còn trong ân hạn) rồi chấm lại.
    if v_bai.chot_boi_gv and p_rev > v_bai.rev and now() <= v_ca.han_nop + private.an_han_nop() then
      update public.attempts
        set bai_lam = bai_lam || p_doi, rev = p_rev, chot_boi_gv = false, lan_cuoi = now(),
            cham_luc = null, dang_cham_luc = null, diem = null, diem_toi_da = null, chi_tiet = null
        where id = v_id
        returning * into v_bai;
    end if;
  else
    if v_ca.trang_thai <> 'mo' then
      raise exception 'CA_DONG';
    end if;
    if now() > v_ca.han_nop + private.an_han_nop() then
      raise exception 'QUA_HAN';
    end if;
    if v_bai.trang_thai not in ('dang_lam', 'khoa') then
      raise exception 'VE_SAI';
    end if;
    update public.attempts
      set bai_lam = case when p_rev > rev then bai_lam || p_doi else bai_lam end,
          rev = greatest(rev, p_rev),
          trang_thai = 'da_nop',
          nop_luc = now(),
          lan_cuoi = now(),
          bien_nhan = 'BN-' || v_ca.ma_phong || '-' || upper(encode(extensions.gen_random_bytes(3), 'hex'))
      where id = v_id
      returning * into v_bai;
  end if;

  return jsonb_build_object(
    'bien_nhan', v_bai.bien_nhan,
    'so_cau_da_lam', (select count(*) from jsonb_object_keys(v_bai.bai_lam)),
    'nop_luc', v_bai.nop_luc,
    'gio_may_chu', now()
  ) || case
    when coalesce((v_ca.cai_dat ->> 'cho_xem_diem')::boolean, false) and v_bai.cham_luc is not null
      then jsonb_build_object('diem', v_bai.diem, 'diem_toi_da', v_bai.diem_toi_da)
    else '{}'::jsonb
  end;
end $$;

revoke execute on function public.ds_ten_phong(text), public.vao_phong_noi_bo(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.ds_ten_phong(text), public.vao_phong_noi_bo(text, uuid, text, text) to service_role;

revoke execute on function public.luu_bai(text, int, jsonb, jsonb), public.nop_bai(text, int, jsonb) from public, authenticated;
grant execute on function public.luu_bai(text, int, jsonb, jsonb), public.nop_bai(text, int, jsonb) to anon, service_role;

revoke execute on all functions in schema private from public, anon, authenticated;
