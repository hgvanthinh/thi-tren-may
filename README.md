# Thi trên máy

App thi định kì trên máy tính đi cùng giaoviendoimoi.com. Trang tĩnh Vite + React + TypeScript; mọi xử lý ở Supabase (Postgres + RPC + Edge Functions).

- Kiến trúc: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (bản 0.5)
- Luật gốc: [.specify/memory/constitution.md](.specify/memory/constitution.md)
- Vòng đầu (spec, plan, tasks, cách chạy): [specs/001-vong-thi-toi-thieu/](specs/001-vong-thi-toi-thieu/) — xem `quickstart.md`

## Lệnh
| Lệnh | Việc |
|---|---|
| `npm test` | dạng câu + bộ kiểm chung, SQL/RLS/vé/rò rỉ trên PGlite, luật chặn, kiểm bảo mật từ xa (tự bỏ qua khi chưa có `.env.local`) |
| `npm run lint` | eslint + dependency-cruiser |
| `npm run build` | tsc + vite + quét gói học sinh + đóng gói mã máy chủ cho hàm edge |
| `npm run dev` | giáo viên `http://localhost:5173/`, học sinh `http://localhost:5173/thi.html` |
| `npm run db:push`, `npm run deploy:ham` | đưa migration và hàm edge lên project (chỉ khi đã được đồng ý) |

Không đưa dữ liệu học sinh thật vào kho mã; dữ liệu thử là tên giả.
