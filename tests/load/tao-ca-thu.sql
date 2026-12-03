-- Chuẩn bị ca thử tải: chạy trong SQL Editor của project THỬ (không bao giờ trên project có dữ liệu thật).
-- Cần đã có ít nhất một ca mở bằng app (để có đề đóng băng đã tải lên kho tệp). Tạo lớp 500 học sinh tên giả,
-- cùng mã cá nhân 2468, và một ca mới 60 phút với mã phòng 900001.
do $$
declare
  v_snap public.exam_snapshots;
  v_lop uuid;
  v_url text;
begin
  select * into v_snap from public.exam_snapshots order by tao_luc desc limit 1;
  select de_url into v_url from public.sessions where snapshot_id = v_snap.id limit 1;
  insert into public.teachers (id, ten) values ('thu-tai', 'Giáo viên thử tải') on conflict do nothing;
  insert into public.classes (teacher_id, ten, nam_hoc) values ('thu-tai', 'Thử tải', '2026-2027') returning id into v_lop;
  insert into public.students (class_id, teacher_id, ma_hs, ho_ten, ma_ca_nhan)
    select v_lop, 'thu-tai', 'TAI' || lpad(i::text, 4, '0'), 'Học sinh thử ' || lpad(i::text, 3, '0'), '2468'
    from generate_series(1, 500) i;
  insert into public.exams (id, teacher_id, ten, noi_dung) values (v_snap.exam_id, 'thu-tai', 'Đề thử tải', '{}') on conflict do nothing;
  insert into public.exam_snapshots (exam_id, teacher_id, ban_hs, ban_dap_an, ds_cau, diem_toi_da, ma_bam)
    values (v_snap.exam_id, 'thu-tai', v_snap.ban_hs, v_snap.ban_dap_an, v_snap.ds_cau, v_snap.diem_toi_da, v_snap.ma_bam)
    returning * into v_snap;
  update public.sessions set trang_thai = 'ket_thuc' where ma_phong = '900001' and trang_thai = 'mo';
  insert into public.sessions (teacher_id, snapshot_id, class_id, ten, ma_phong, thoi_luong_phut, han_nop, de_url, cai_dat)
    values ('thu-tai', v_snap.id, v_lop, 'Ca thử tải', '900001', 60, now() + interval '60 minutes', v_url, '{"khoa_sau": 0}');
end $$;

-- Sau khi chạy k6: đối chiếu "0 câu mất" (so với chỉ số cau_da_gui của k6).
-- select count(*) bai_nop, sum((select count(*) from jsonb_object_keys(bai_lam))) so_cau
-- from public.attempts a join public.sessions s on s.id = a.session_id where s.ma_phong = '900001';

-- Dọn sau khi thử: delete from public.teachers where id = 'thu-tai';
