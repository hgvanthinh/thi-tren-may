// Đề mẫu: giao diện giáo viên tạo đề bằng một nút; quét gói dùng làm mốc. Tên trường là tên giả (kho Public).
// Theo đề Tin học 9 cuối kì I (cấu trúc CV 7991): phần đúng/sai giữ 2 câu, thêm phần trả lời ngắn; phần thực hành không lên máy.
// Không đáp án nào ở đây được phép xuất hiện trong gói JS của học sinh (scripts/quet-goi.mjs).
export const DE_MAU = {
  ten: 'Đề mẫu – Kiểm tra cuối kì I – Tin học 9',
  noi_dung: {
    tieuDe: {
      truong: 'Trường THCS Mẫu',
      kyThi: 'Kiểm tra cuối học kì I năm học 2026 – 2027',
      mon: 'Môn: Tin học 9',
      thoiGian: 'Thời gian: 45 phút (không kể thời gian giao đề)',
      maDe: '',
    },
    nhom: [
      {
        ten: 'Câu trắc nghiệm nhiều phương án lựa chọn',
        ngu_lieu: null,
        cau: [
          { id: 'q1', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Đâu không phải là ứng dụng của máy tính trong lĩnh vực giải trí?', phuong_an: ['Nghe nhạc trực tuyến', 'Chơi game online', 'Chẩn đoán bệnh tật', 'Xem phim'], dung: 2 },
          { id: 'q2', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Khi em thấy một Youtuber nổi tiếng quảng cáo sản phẩm trên mạng, em sẽ ứng xử như thế nào?', phuong_an: ['Chia sẻ thông tin với người thân vì Youtuber là một nguồn thông tin đáng tin cậy', 'Sử dụng sản phẩm vì Youtuber là một bảo đảm cho sản phẩm đã qua kiểm định', 'Cân nhắc, đánh giá chất lượng thông tin trước khi sử dụng sản phẩm', 'Không sử dụng và cảnh báo người thân về nguồn tin kém chất lượng'], dung: 2 },
          { id: 'q3', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Đâu không phải là tiêu chí để đánh giá chất lượng thông tin?', phuong_an: ['Tính mới', 'Tính chính xác', 'Tính phổ biến', 'Tính sử dụng được'], dung: 2 },
          { id: 'q4', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Hiện nay trên một số trang mạng xã hội như Tiktok, Facebook, ….thường xuất hiện các từ ngữ xấu, các tiếng lóng như: bọn Nam Kỳ, Parky, Hoa Thanh Quế,…Theo em, các ngôn từ đó thể hiện hành vi nào?', phuong_an: ['Quảng cáo không phù hợp', 'Vi phạm luật sở hữu trí tuệ', 'Phân biệt vùng miền', 'Phân biệt giới'], dung: 2 },
          { id: 'q5', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Việc sử dụng phần mềm mô phỏng pha màu sẽ giúp em điều gì?', phuong_an: ['Nâng cao giá thành sản phẩm', 'Tiết kiệm thời gian', 'Cả nâng cao giá thành sản phẩm và tiết kiệm thời gian', 'Không giúp được điều gì'], dung: 1 },
          { id: 'q6', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Từ nào còn thiếu trong chỗ trống:\nPhần mềm mô phỏng thể hiện ………… sự vận động của một đối tượng, cho phép người dùng tương tác và tìm hiểu cách thức hoạt động của đối tượng đó', phuong_an: ['sinh động', 'trực quan', 'hết mình', 'sáng tạo'], dung: 1 },
          { id: 'q7', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Thí nghiệm nào dưới đây chỉ có thể quan sát thông qua phần mềm mô phỏng:', phuong_an: ['Pha màu', 'Lắp mạch điện đơn giản', 'Chuyển hóa năng lượng', 'Sự tương tác của các nguyên tử'], dung: 3 },
          { id: 'q8', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Đâu không phải là lợi ích của phần mềm mô phỏng:', phuong_an: ['Hạn chế những tình huống có thể làm hỏng thiết bị hoặc gây nguy hiểm cho con người', 'Tạo ra nhiều tình huống để luyện tập hoặc nghiên cứu đối tượng một cách đầy đủ', 'Giúp người sử dụng nghiên cứu những nội dung lý thuyết một cách trực quan, sinh động bằng cách tương tác với phần mềm', 'Cho phép người sử dụng tiếp xúc trực tiếp với các thiết bị thí nghiệm thực tế.'], dung: 3 },
          { id: 'q9', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Từ nào còn thiếu trong chỗ trống:\nLợi ích của phần mềm mô phỏng là …………… nghiên cứu đối tượng một cách toàn diện, sinh động và an toàn với chi phí thấp hơn nghiên cứu trực tiếp trong thực tế', phuong_an: ['trực tiếp', 'hỗ trợ', 'hạn chế', 'tạo ra'], dung: 1 },
          { id: 'q10', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Phát biểu nào sau đây không chính xác?', phuong_an: ['Mọi phần mềm mô phỏng đều miễn phí sử dụng', 'Cần lưu ý sử dụng các phần mềm mô phỏng có chất lượng cao', 'Người sử dụng cần chú ý đến bản quyền phần mềm mô phỏng', 'Có nhiều loại phần mềm mô phỏng phục vụ tìm hiểu các nội dung khác nhau'], dung: 0 },
          { id: 'q11', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Địa chỉ của phần mềm mô phỏng PhET là?', phuong_an: ['phet.com.vn', 'phet.edu', 'phet.colorado.edu', 'phet.colorado.vn'], dung: 2 },
          { id: 'q12', type: 'trac-nghiem', v: 1, diem: 0.25, de: 'Trong phần mềm mô phỏng, ta cần dùng thiết bị nào để đo cường độ dòng điện?', phuong_an: ['Bóng đèn', 'Vôn kế', 'Ampe kế', 'Nhiệt kế'], dung: 2 },
        ],
      },
      {
        ten: 'Câu trắc nghiệm đúng sai',
        ngu_lieu: null,
        cau: [
          {
            id: 'q13', type: 'dung-sai', v: 1, diem: 1,
            de: 'Trong những phát biểu sau về ảnh hưởng của công nghệ, phát biểu nào đúng? Phát biểu nào sai?',
            y: [
              'Công nghệ thông tin có tác động không đáng kể tới xã hội',
              'Công nghệ thông tin có thể thay đổi tích cực lĩnh vực giáo dục',
              'Bằng cách sử dụng Internet, mọi người có thể bổ sung sự hiểu biết của mình gần như mọi lúc, mọi nơi.',
              'Việc ngại giao tiếp trong cuộc sống đời thường là một ví dụ cho thấy ảnh hưởng xấu của công nghệ thông tin',
            ],
            dung: [false, true, true, true],
          },
          {
            id: 'q14', type: 'dung-sai', v: 1, diem: 1,
            de: 'Để chuẩn bị tốt cho việc học Tin học lớp 9, bạn An tìm hiểu thông tin về lớp lập trình Scratch trực tuyến. Tuy nhiên do không đọc kỹ thông tin mà chỉ tập trung vào các thông tin được đăng ở thời điểm gần nhất, bạn An lại đăng ký vào lớp học ngôn ngữ C++.',
            y: [
              'Bạn An có thể tiếp tục học C++ vì ngôn ngữ lập trình nào cũng giống hệt nhau',
              'Bạn An đã thiếu sự đánh giá chất lượng thông tin trước khi đăng ký',
              'Bạn An đang quan tâm tới “tính mới” của thông tin',
              'Sơ suất này của bạn An là do vi phạm vào tiêu chí “Tính phổ biến” khi đánh giá chất lượng thông tin',
            ],
            dung: [false, true, true, false],
          },
        ],
      },
      {
        ten: 'Câu trắc nghiệm trả lời ngắn',
        ngu_lieu: null,
        cau: [
          { id: 'q15', type: 'tra-loi-ngan', v: 1, diem: 0.5, de: 'Tỉ lệ vàng giữa các đoạn thẳng trong ngôi sao 5 cánh cách đều nhau có giá trị xấp xỉ bằng bao nhiêu? (làm tròn đến hai chữ số thập phân)', dap_an: ['1,62', '1.62'] },
          { id: 'q16', type: 'tra-loi-ngan', v: 1, diem: 0.5, de: 'Viết tên phần mềm mô phỏng dùng để tìm hiểu tỉ lệ cắt đoạn thẳng trong ngôi sao 5 cánh cách đều nhau.', dap_an: ['Geometer\'s Sketchpad', 'Geometers Sketchpad', 'Geometer Sketchpad', 'Sketchpad', 'GSP'] },
          { id: 'q17', type: 'tra-loi-ngan', v: 1, diem: 0.5, de: 'Nhóm của An muốn trình bày các công việc cần làm trong học kỳ I thành một chủ đề ở giữa và nhiều nhánh tỏa ra. Nhóm nên dùng loại sơ đồ nào?', dap_an: ['sơ đồ tư duy', 'tư duy', 'mind map', 'mindmap'] },
          { id: 'q18', type: 'tra-loi-ngan', v: 1, diem: 0.5, de: 'Các hành vi bị cấm khi sử dụng dịch vụ Internet và thông tin trên mạng được quy định trong Nghị định số …/2013/NĐ-CP. Điền số còn thiếu.', dap_an: ['72', '72/2013/NĐ-CP'] },
        ],
      },
      {
        ten: 'Thực hành',
        ngu_lieu: null,
        cau: [
          { id: 'q19', type: 'tu-luan', v: 1, diem: 1, noi_lam: 'may_tinh', de: 'Em hãy truy cập Internet tìm hiểu các hành vi bị cấm trong Nghị định số 72/2013/NĐ-CP. Tạo một tệp Word để ghi lại các hành vi đó. Lưu tệp vào ổ đĩa C:\\, thư mục Documents với tên Câu 19_Họ tên_Lớp.docx (ví dụ: Câu 19_Nguyễn Văn A_9A.docx).' },
          { id: 'q20', type: 'tu-luan', v: 1, diem: 1, noi_lam: 'may_tinh', de: 'Tạo một sơ đồ tư duy trên máy tính để trình bày tóm tắt về các hành vi bị cấm trong Nghị định số 72/2013/NĐ-CP. Lưu tệp vào ổ đĩa C:\\, thư mục Documents với tên Câu 20_Họ tên_Lớp.emm (ví dụ: Câu 20_Nguyễn Văn A_9A.emm).' },
          { id: 'q21', type: 'tu-luan', v: 1, diem: 1, noi_lam: 'may_tinh', de: 'Tìm kiếm các hình ảnh, video, bài viết trên Internet để đính kèm vào sơ đồ tư duy đã tạo ở câu 20. Các tệp hoặc liên kết đính kèm phải phù hợp với nội dung chủ đề. Lưu tệp.' },
        ],
      },
    ],
  },
};

/** Chuỗi chỉ có trong đề mẫu (chữ không dấu để bộ đóng gói không đổi cách viết): gói JS học sinh không được chứa. */
export const MOC_QUET_GOI = ['phet.colorado.vn', 'Parky', 'Sketchpad'];
