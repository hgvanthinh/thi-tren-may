-- Bảng dữ liệu (ARCHITECTURE mục 6, specs/001/data-model.md). Chỉ thêm migration mới, không sửa tệp này sau khi đã chạy.
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;

-- Bí mật ký vé học sinh: sinh ngẫu nhiên, chỉ hàm security definer đọc được.
create table private.bi_mat (
  ten text primary key,
  gia_tri text not null
);
insert into private.bi_mat (ten, gia_tri)
values ('ky_ve', encode(extensions.gen_random_bytes(32), 'hex'));

create table public.teachers (
  id text primary key,
  ten text not null default '' check (length(ten) <= 120),
  truong text not null default '' check (length(truong) <= 200),
  tao_luc timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id text not null references public.teachers (id) on delete cascade,
  ten text not null check (length(ten) between 1 and 50),
  nam_hoc text not null check (nam_hoc ~ '^[0-9]{4}-[0-9]{4}$'),
  tao_luc timestamptz not null default now()
);
create index on public.classes (teacher_id);

-- Đúng 4 trường dữ liệu học sinh: mã HS, họ tên, lớp, mã cá nhân 4 số (constitution IV).
create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  teacher_id text not null references public.teachers (id) on delete cascade,
  ma_hs text not null check (length(ma_hs) between 1 and 30),
  ho_ten text not null check (length(ho_ten) between 1 and 100),
  ma_ca_nhan text not null check (ma_ca_nhan ~ '^[0-9]{4}$'),
  unique (class_id, ma_hs)
);
create index on public.students (teacher_id);

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  teacher_id text not null references public.teachers (id) on delete cascade,
  ten text not null check (length(ten) between 1 and 200),
  nguon text not null default 'mau' check (nguon in ('mau', 'gvdm', 'word')),
  gvdm_id text,
  phien_ban int,
  noi_dung jsonb not null,
  tao_luc timestamptz not null default now()
);
create index on public.exams (teacher_id);

create table public.exam_snapshots (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  teacher_id text not null references public.teachers (id) on delete cascade,
  ban_hs jsonb not null,
  ban_dap_an jsonb not null,
  ds_cau jsonb not null,
  diem_toi_da numeric not null check (diem_toi_da > 0),
  ma_bam text not null check (ma_bam ~ '^[0-9a-f]{64}$'),
  tao_luc timestamptz not null default now()
);

-- Đề đóng băng không đổi sau khi tạo (chỉ cho xoá dây chuyền khi xoá giáo viên/đề).
create function private.chan_sua_de_dong_bang() returns trigger
language plpgsql as $$
begin
  raise exception 'DE_DONG_BANG';
end $$;
create trigger chan_sua before update on public.exam_snapshots
  for each row execute function private.chan_sua_de_dong_bang();

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  teacher_id text not null references public.teachers (id) on delete cascade,
  -- Đề/lớp đã có ca thi thì không xoá được (NO ACTION); xoá cả tài khoản giáo viên vẫn dọn dây chuyền.
  snapshot_id uuid not null references public.exam_snapshots (id),
  class_id uuid not null references public.classes (id),
  ten text not null default '',
  ma_phong text not null check (ma_phong ~ '^[0-9]{6}$'),
  bat_dau timestamptz not null default now(),
  thoi_luong_phut int not null check (thoi_luong_phut between 5 and 240),
  han_nop timestamptz not null,
  cai_dat jsonb not null default '{}',
  trang_thai text not null default 'mo' check (trang_thai in ('mo', 'ket_thuc')),
  de_url text not null,
  tao_luc timestamptz not null default now()
);
create unique index sessions_ma_phong_dang_mo on public.sessions (ma_phong) where trang_thai = 'mo';
create index on public.sessions (teacher_id);

-- Dòng duy nhất được ghi liên tục trong giờ thi; fillfactor 70 để cập nhật tại chỗ (HOT).
create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  -- Bài đã làm không mất theo khi xoá ca/học sinh (NO ACTION).
  session_id uuid not null references public.sessions (id),
  student_id uuid not null references public.students (id),
  teacher_id text not null references public.teachers (id) on delete cascade,
  may text,
  -- Đời vé: tăng khi giáo viên cho đổi máy, mọi vé cũ (kể cả của máy quay lại sau đó) hết dùng được.
  the_ve int not null default 0,
  hat_giong int not null default (floor(random() * 2147483647))::int,
  bai_lam jsonb not null default '{}',
  rev int not null default 0,
  trang_thai text not null default 'chua_vao' check (trang_thai in ('chua_vao', 'dang_lam', 'khoa', 'da_nop')),
  sai_ma int not null default 0,
  roi_man_hinh int not null default 0,
  -- rev lớn nhất của sự việc đã đếm: gói sau gửi lại sự việc cũ không bị đếm lần hai.
  su_viec_rev int not null default 0,
  vao_luc timestamptz,
  lan_cuoi timestamptz,
  nop_luc timestamptz,
  bien_nhan text,
  -- Bài bị chốt khi giáo viên kết thúc ca; máy gửi gói cuối muộn (≤ 5 phút) thì bỏ cờ.
  chot_boi_gv boolean not null default false,
  diem numeric,
  diem_toi_da numeric,
  chi_tiet jsonb,
  -- Hàng đợi chấm: dang_cham_luc = mốc nhận mẻ (thẻ của máy chấm), cham_luc = đã chấm xong.
  dang_cham_luc timestamptz,
  cham_luc timestamptz,
  unique (session_id, student_id)
) with (fillfactor = 70);
create index on public.attempts (session_id);
create index attempts_hang_doi_cham on public.attempts (session_id) where trang_thai = 'da_nop' and cham_luc is null;

-- Sự việc: chỉ thêm, chia bảng theo tháng (bảng mặc định giữ phần chưa có bảng tháng).
create table public.attempt_events (
  id bigint generated always as identity,
  attempt_id uuid not null,
  session_id uuid not null,
  teacher_id text not null,
  loai text not null check (loai in ('roi_man_hinh', 'mat_mang', 'co_mang', 'sai_ma', 'may_khac', 'khoa', 'mo_khoa', 'ket_thuc_ca')),
  du_lieu jsonb not null default '{}',
  luc timestamptz not null default now(),
  primary key (id, luc)
) partition by range (luc);
create table public.attempt_events_mac_dinh partition of public.attempt_events default;
create index on public.attempt_events (session_id);

create table public.accepted_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  teacher_id text not null references public.teachers (id) on delete cascade,
  cau_id text not null,
  dap_an text not null check (length(dap_an) between 1 and 100),
  tao_luc timestamptz not null default now(),
  unique (session_id, cau_id, dap_an)
);
