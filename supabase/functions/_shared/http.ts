// Phần HTTP dùng chung của các hàm edge: CORS, trả JSON, mã lỗi ngắn (không lộ lỗi gốc).
export const cors = {
  // Tạm mở cho mọi nguồn khi thử; khi có tên miền thật thì đặt biến TEN_MIEN_APP.
  'Access-Control-Allow-Origin': Deno.env.get('TEN_MIEN_APP') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function traJson(du_lieu: unknown, trang_thai = 200): Response {
  return new Response(JSON.stringify(du_lieu), {
    status: trang_thai,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

const MA_HTTP: Record<string, number> = {
  DU_LIEU_SAI: 400, CHUA_DANG_NHAP: 401, SAI_MA: 401, KHONG_CO: 404, PHONG_KHONG_CO: 404,
  MAY_KHAC: 409, DA_NOP: 409, HET_GIO: 410, DE_LOI: 422, BI_KHOA: 423, LOI_MAY_CHU: 500,
};

export function traLoi(loi: string, them: Record<string, unknown> = {}): Response {
  return traJson({ loi, ...them }, MA_HTTP[loi] ?? 400);
}

export const laUuid = (x: unknown): x is string =>
  typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);

export const env = (ten: string): string => {
  const v = Deno.env.get(ten);
  if (!v) throw new Error('thiếu biến môi trường ' + ten);
  return v;
};
