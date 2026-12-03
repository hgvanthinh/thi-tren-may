-- Mặc định cấm hết (constitution III, ARCHITECTURE 10.1): RLS mọi bảng, anon không quyền bảng nào,
-- hàm mới không tự cấp EXECUTE cho ai; giáo viên chỉ thấy dòng của mình.

-- Hàm tạo sau migration này không tự mở cho PUBLIC/anon; từng hàm được cấp quyền rõ ràng.
-- Quyền mặc định EXECUTE của PUBLIC là quyền toàn cục: phải thu ở mức toàn cục (không kèm schema) mới mất.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on schema private from public;
revoke all on all tables in schema private from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

-- Định danh giáo viên: `sub` trong JWT (chữ), để sau đổi sang uid Firebase GVĐM không phải đổi kiểu cột.
create function public.gv() returns text
language sql stable
set search_path = ''
as $$ select nullif(auth.jwt() ->> 'sub', '') $$;
revoke execute on function public.gv() from public, anon;
grant execute on function public.gv() to authenticated, service_role;

alter table private.bi_mat enable row level security;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.exams enable row level security;
alter table public.exam_snapshots enable row level security;
alter table public.sessions enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_events enable row level security;
alter table public.attempt_events_mac_dinh enable row level security;
alter table public.accepted_answers enable row level security;

-- Giáo viên chỉ ghi trực tiếp những bảng mình soạn; đề đóng băng, ca, bài làm, sự việc ghi qua hàm máy chủ.
revoke all on public.exam_snapshots, public.sessions, public.attempts, public.attempt_events,
  public.attempt_events_mac_dinh, public.accepted_answers from authenticated;
grant select on public.exam_snapshots, public.sessions, public.attempts, public.attempt_events,
  public.accepted_answers to authenticated;
revoke delete on public.teachers from authenticated;

create policy gv_cua_minh on public.teachers for all to authenticated
  using (id = (select public.gv())) with check (id = (select public.gv()));

create policy gv_cua_minh on public.classes for all to authenticated
  using (teacher_id = (select public.gv())) with check (teacher_id = (select public.gv()));

-- Thêm học sinh: lớp cũng phải của mình (không cài được học sinh vào lớp người khác).
create policy gv_cua_minh on public.students for all to authenticated
  using (teacher_id = (select public.gv()))
  with check (
    teacher_id = (select public.gv())
    and exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = (select public.gv()))
  );

create policy gv_cua_minh on public.exams for all to authenticated
  using (teacher_id = (select public.gv())) with check (teacher_id = (select public.gv()));

create policy gv_doc on public.exam_snapshots for select to authenticated using (teacher_id = (select public.gv()));
create policy gv_doc on public.sessions for select to authenticated using (teacher_id = (select public.gv()));
create policy gv_doc on public.attempts for select to authenticated using (teacher_id = (select public.gv()));
create policy gv_doc on public.attempt_events for select to authenticated using (teacher_id = (select public.gv()));
create policy gv_doc on public.accepted_answers for select to authenticated using (teacher_id = (select public.gv()));
