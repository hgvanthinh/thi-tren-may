// Tạm đóng trang (20/12/2026): chờ hoàn thiện pháp lý. Hai tệp src/main-*.tsx chỉ hiện dòng này;
// mở lại thì khôi phục hai tệp đó từ git (bản trước commit tạm đóng) và xoá tệp này.
export const THONG_BAO_TAM_DONG =
  'Trang web đang tạm dừng để hoàn thiện thủ tục pháp lý. Xin lỗi thầy cô vì đã làm mất thời gian. Liên hệ: 0363.357.745.';

export function hienThongBaoTamDong(): void {
  const o = document.getElementById('app')!;
  o.textContent = THONG_BAO_TAM_DONG;
  o.style.cssText = 'font: 1.15rem/1.6 system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1rem; text-align: center';
}
