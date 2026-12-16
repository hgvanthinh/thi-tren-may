// Đề mẫu: giao diện giáo viên tạo đề bằng một nút; quét gói dùng làm mốc. Tên trường là tên giả (kho Public).
// Không đáp án nào ở đây được phép xuất hiện trong gói JS của học sinh (scripts/quet-goi.mjs).
export const DE_MAU = {
  ten: 'Đề mẫu – Kiểm tra cuối kì I – Tin học 9',
  noi_dung: {
    tieuDe: {
      truong: 'Trường THCS Mẫu',
      kyThi: 'Đề kiểm tra cuối kỳ I năm học 2026 – 2027',
      mon: 'Môn: Tin học lớp 9',
      thoiGian: 'Thời gian làm bài: 45 phút, không kể thời gian phát đề',
      maDe: '001',
    },
    nhom: [
      {
        ten: 'PHẦN TRẮC NGHIỆM',
        ngu_lieu: null,
        cau: [
          { id: 'q1', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Thiết bị nào dưới đây không gắn bộ xử lí thông tin?', phuong_an: ['Ti vi kỹ thuật số.', 'Điện thoại thông minh.', 'Ô tô lái tự động.', 'Bếp ga thông thường.'], dung: 3 },
          { id: 'q2', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Máy chụp cắt lớp là một thiết bị được gắn bộ xử lý. Thiết bị này được sử dụng trong lĩnh vực nào?', phuong_an: ['Y tế.', 'Giáo dục', 'Nông nghiệp', 'Truyền thông.'], dung: 0 },
          { id: 'q3', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Khi nói: “Máy tính không cần nghỉ ngơi!”, ta đang nhắc đến khả năng nào của máy tính?', phuong_an: ['Khả năng tính toán nhanh', 'Khả năng tính toán bền bỉ', 'Khả năng quyết tâm', 'Khả năng trung thành với mệnh lệnh'], dung: 1 },
          { id: 'q4', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Những từ nào còn thiếu trong chỗ trống?\nMáy tính có khả năng tính toán ……, bền bỉ, chính xác; lưu trữ dữ liệu với dung lượng ……; kết nối toàn cầu với tốc độ …….', phuong_an: ['nhanh – lớn – cao', 'lớn – vô hạn - nhanh', 'nhanh – vô hạn – lớn', 'cao – nhanh – lớn'], dung: 0 },
          { id: 'q5', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Khi em thấy một Youtuber nổi tiếng quảng cáo sản phẩm trên mạng, em sẽ ứng xử như thế nào?', phuong_an: ['Chia sẻ thông tin với người thân vì Youtuber là một nguồn thông tin đáng tin cậy', 'Sử dụng sản phẩm vì Youtuber là một bảo đảm cho sản phẩm đã qua kiểm định', 'Cân nhắc, đánh giá chất lượng thông tin trước khi sử dụng sản phẩm', 'Không sử dụng và cảnh báo người thân về nguồn tin kém chất lượng'], dung: 2 },
          { id: 'q6', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Đâu không là tiêu chí để đánh giá chất lượng thông tin?', phuong_an: ['Tính mới', 'Tính chính xác', 'Tính phổ biến', 'Tính sử dụng được'], dung: 2 },
          { id: 'q7', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Bạn An tìm kiếm thông tin về giá cả một chiếc máy tính, bạn ấy tập trung vào các thông tin được đăng ở thời điểm gần nhất. Bạn An đang cố gắng đảm bảo tiêu chí nào của chất lượng thông tin?', phuong_an: ['Tính chính xác', 'Tính phổ biến', 'Tính thời điểm', 'Tính mới'], dung: 3 },
          { id: 'q8', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Để chuẩn bị tốt cho việc học Tin học lớp 9, bạn An tìm hiểu thông tin về lớp lập trình Scratch trực tuyến. Tuy nhiên do không đọc kỹ thông tin, bạn An lại đăng ký vào lớp học ngôn ngữ Python. Sơ suất này của bạn An là do vi phạm vào tiêu chí nào khi đánh giá chất lượng thông tin?', phuong_an: ['Tính mới', 'Tính sử dụng được', 'Tính phổ biến', 'Tính đầy đủ'], dung: 1 },
          { id: 'q9', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Công nghệ kĩ thuật số có tác động tiêu cực đến môi trường như thế nào?', phuong_an: ['Nguy cơ thất nghiệp tăng.', 'Tổn hại thị lực.', 'Giúp tiết kiệm thời gian di chuyển.', 'Tạo ra rác thải điện tử.'], dung: 3 },
          { id: 'q10', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Công nghệ kĩ thuật số có tác động tiêu cực đến xã hội như thế nào?', phuong_an: ['Thúc đẩy các nền kinh tế truyền thống chuyển đổi sang kinh tế tri thức.', 'Hạn chế những ý tưởng sáng tạo do thói quen tìm kiếm trên Google.', 'Khiến cho một bộ phận người dân yếu thế như người già, người khuyết tật ngày càng tụt hậu.', 'Tăng nguy cơ mắc các bệnh liên quan đến tim mạch, tiểu đường, ung thư và béo phì do ít vận động.'], dung: 2 },
          { id: 'q11', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Hành động nào sau đây không vi phạm pháp luật, trái đạo đức, thiếu văn hóa?', phuong_an: ['Tải về hình ảnh trên Internet khi chưa có sự cho phép của chủ sở hữu và sử dụng như là của mình', 'Sử dụng ngôn ngữ phản cảm khi giao tiếp trên mạng xã hội', 'Chúc mừng sinh nhật bạn trên mạng xã hội', 'Đăng hình ảnh, video bôi nhọ, xúc phạm tập thể hoặc cá nhân lên mạng.'], dung: 2 },
          { id: 'q12', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Phương án nào sau đây không là tác động tiêu cực của công nghệ số đến đời sống con người?', phuong_an: ['Thông tin cá nhân bị rò rỉ và sử dụng bất hợp pháp.', 'Cung cấp các công cụ giáo dục tiên tiến.', 'Thiết bị số nhanh chóng trở nên lỗi thời.', 'Người dân ở các vùng khó khăn ngày càng tụt hậu.'], dung: 1 },
          { id: 'q13', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Từ nào còn thiếu trong chỗ trống:\nPhần mềm mô phỏng thể hiện ………… sự vận động của một đối tượng, cho phép người dùng tương tác và tìm hiểu cách thức hoạt động của đối tượng đó', phuong_an: ['sinh động', 'trực quan', 'hết mình', 'sáng tạo'], dung: 1 },
          { id: 'q14', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Thí nghiệm nào dưới đây chỉ có thể quan sát thông qua phần mềm mô phỏng:', phuong_an: ['Pha màu', 'Lắp mạch điện đơn giản', 'Chuyển hóa năng lượng', 'Sự tương tác của các nguyên tử'], dung: 3 },
          { id: 'q15', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Đâu không là lợi ích của phần mềm mô phỏng:', phuong_an: ['Hạn chế những tình huống có thể làm hỏng thiết bị hoặc gây nguy hiểm cho con người', 'Tạo ra nhiều tình huống để luyện tập hoặc nghiên cứu đối tượng một cách đầy đủ', 'Giúp người sử dụng nghiên cứu những nội dung lý thuyết một cách trực quan, sinh động bằng cách tương tác với phần mềm', 'Cho phép người sử dụng tiếp xúc trực tiếp với các thiết bị thí nghiệm thực tế.'], dung: 3 },
          { id: 'q16', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Từ nào còn thiếu trong chỗ trống:\nLợi ích của phần mềm mô phỏng là …………… nghiên cứu đối tượng một cách toàn diện, sinh động và an toàn với chi phí thấp hơn nghiên cứu trực tiếp trong thực tế', phuong_an: ['trực tiếp', 'hỗ trợ', 'hạn chế', 'tạo ra'], dung: 1 },
          { id: 'q17', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Phát biểu nào sau đây đúng?', phuong_an: ['Các phần mềm mô phỏng có chất lượng giống nhau.', 'Phần mềm mô phỏng giúp người sử dụng nghiên cứu những nội dung thực hành một cách trực quan, sinh động bằng cách tương tác với phần mềm.', 'Phần mềm mô phỏng thể hiện trực quan sự vận động của một đối tượng, cho phép người dùng tương tác và tìm hiểu cách thức hoạt động của đối tượng đó.', 'Hệ màu RYB bao gồm màu đỏ, vàng, lục.'], dung: 2 },
          { id: 'q18', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Phát biểu nào sau đây không chính xác?', phuong_an: ['Mọi phần mềm mô phỏng đều miễn phí sử dụng', 'Cần lưu ý sử dụng các phần mềm mô phỏng có chất lượng cao', 'Người sử dụng cần chú ý đến bản quyền phần mềm mô phỏng', 'Có nhiều loại phần mềm mô phỏng phục vụ tìm hiểu các nội dung khác nhau'], dung: 0 },
          { id: 'q19', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Địa chỉ của phần mềm mô phỏng PhET là?', phuong_an: ['phet.com.vn', 'phet.edu', 'phet.colorado.edu', 'phet.colorado.vn'], dung: 2 },
          { id: 'q20', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Phần mềm PhET không mô phỏng thí nghiệm nào dưới đây?', phuong_an: ['Chuyển hóa năng lượng', 'Đo cường độ dòng điện', 'Quan sát hình dạng các phân tử', 'Pha màu'], dung: 2 },
          { id: 'q21', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Trong phần mềm mô phỏng, ta cần dùng thiết bị nào để đo cường độ dòng điện?', phuong_an: ['Bóng đèn', 'Vôn kế', 'Ampe kế', 'Nhiệt kế'], dung: 2 },
          { id: 'q22', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Để đo cường độ dòng điện, cần nối thiết bị đo với mạch điện như thế nào?', phuong_an: ['Thiết bị được nối song song với mạch điện', 'Thiết bị được nối nối tiếp với mạch điện', 'Nối song song hay nối tiếp đều được', 'Nối song song và nối tiếp đều sai'], dung: 1 },
          { id: 'q23', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Phần mềm nào được sử dụng để tìm hiểu tỷ lệ cắt đoạn thẳng xuất hiện trong một ngôi sao có 5 cánh cách đều nhau?', phuong_an: ['PhET', 'Crocodile Physics', 'Chemlab', 'Geometer\'s Sketchpad'], dung: 3 },
          { id: 'q24', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Tỉ lệ vàng giữa các đoạn thẳng có giá trị xấp xỉ bằng bao nhiêu?', phuong_an: ['1', '1,36', '1,62', '1,86'], dung: 2 },
          { id: 'q25', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Em có thể tạo bài trình chiếu để trình bày thông tin bằng phần mềm nào?', phuong_an: ['Microsoft Word.', 'Microsoft Outlook.', 'Microsoft PowerPoint.', 'Microsoft OneNote.'], dung: 2 },
          { id: 'q26', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Em có thể chia sẻ thông tin bằng', phuong_an: ['Sơ đồ thuật toán.', 'Sơ đồ tư duy.', 'Sơ đồ khối.', 'Sơ đồ mạch điện.'], dung: 1 },
          { id: 'q27', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Cách dễ dàng nhất để hợp tác và trao đổi thông tin là', phuong_an: ['chia sẻ sơ đồ tư duy hoặc bài trình chiếu để các thành viên khác xem.', 'chia sẻ sơ đồ tư duy hoặc bài trình chiếu để cộng tác theo thời gian thực.', 'chia sẻ sơ đồ tư duy hoặc bài trình chiếu để các thành viên khác chủ động cập nhật.', 'sử dụng sơ đồ tư duy hoặc bài trình chiếu để trình bày trực tiếp.'], dung: 1 },
          { id: 'q28', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Nếu trình bày tiến trình lịch sử thì loại sơ đồ nào sẽ phát huy hiệu quả?', phuong_an: ['Sơ đồ dòng thời gian.', 'Sơ đồ quy trình.', 'Sơ đồ vòng đời.', 'Sơ đồ luồng dữ liệu.'], dung: 0 },
        ],
      },
    ],
  },
};

/** Chuỗi chỉ có trong đề mẫu (chữ không dấu để bộ đóng gói không đổi cách viết): gói JS học sinh không được chứa. */
export const MOC_QUET_GOI = ['phet.colorado.vn', 'Crocodile Physics', 'Microsoft OneNote'];
