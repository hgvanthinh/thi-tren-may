// Mã QR của link vào phòng thi, vẽ bằng một <path> SVG (không chèn HTML, không canvas).
import qrcode from 'qrcode-generator';

/** Số ô mỗi cạnh và đường SVG của các ô tối (gộp các ô tối liền nhau trên một hàng thành một hình chữ nhật).
 *  Mức sửa lỗi M: vẫn quét được khi chiếu lên máy chiếu hơi mờ. */
export function duongQr(chu: string): { co: number; d: string } {
  const qr = qrcode(0, 'M');
  qr.addData(chu);
  qr.make();
  const co = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < co; r++) {
    for (let c = 0; c < co; c++) {
      if (!qr.isDark(r, c)) continue;
      let dai = 1;
      while (c + dai < co && qr.isDark(r, c + dai)) dai++;
      d += `M${c} ${r}h${dai}v1h-${dai}z`;
      c += dai;
    }
  }
  return { co, d };
}
