// Vòng gửi lưu bài: mỗi lúc chỉ một lần gửi và một hẹn giờ, kể cả khi mạng chập chờn gọi gửi sớm liên tiếp.

const GUI_SOM_MS = 500;

/** `gui` trả số giây chờ đến lần sau, hoặc null để dừng hẳn. */
export function vongGui(gui: () => Promise<number | null>, choDauMs = 1000) {
  let hen: ReturnType<typeof setTimeout>;
  let dangGui = false;
  let canGuiSom = false;
  let daDung = false;
  const chay = async () => {
    dangGui = true;
    const cho = await gui();
    dangGui = false;
    if (daDung || cho === null) return;
    hen = setTimeout(chay, canGuiSom ? GUI_SOM_MS : cho * 1000);
    canGuiSom = false;
  };
  hen = setTimeout(chay, choDauMs);
  return {
    /** Có mạng lại: gửi sớm. Đang gửi dở thì chờ xong rồi mới gửi tiếp. */
    guiSom() {
      if (dangGui) {
        canGuiSom = true;
        return;
      }
      clearTimeout(hen);
      hen = setTimeout(chay, GUI_SOM_MS);
    },
    dung() {
      daDung = true;
      clearTimeout(hen);
    },
  };
}
