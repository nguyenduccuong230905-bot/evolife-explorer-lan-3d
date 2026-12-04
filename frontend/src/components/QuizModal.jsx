// === IMPORT THƯ VIỆN VÀ DỮ LIỆU ===
// React: thư viện giao diện chính
// useState: tạo biến state (dữ liệu thay đổi được trong component)
// useEffect: chạy side effect khi component mount/update (ví dụ: gọi API, đếm ngược)
// useRef: tạo biến tham chiếu không gây re-render khi thay đổi (dùng cho timer)
import React, { useState, useEffect, useRef } from 'react';
// Import dữ liệu sinh vật từ file data (danh sách tất cả sinh vật trong game)
import { creaturesData } from '../data/creatures';
import { API_BASE } from '../config/api';

// Danh sách "Sự thật thú vị" hiển thị ngẫu nhiên trên màn hình chờ nạp 1.000+ câu hỏi
// Giúp người chơi luôn hào hứng, không bị nhàm chán khi chờ Server đồng bộ bộ đề
const LOADING_FUN_FACTS = [
  "💡 Bạn có biết? Lực cắn của Khủng long bạo chúa T-Rex lên tới 6 tấn — đủ sức nghiền nát cả một chiếc xe hơi!",
  "💡 Bạn có biết? Bọ ba thùy (Trilobite) đã thống trị đại dương suốt 270 triệu năm, lâu hơn cả thời đại của toàn bộ loài khủng long!",
  "💡 Bạn có biết? Chuồn chuồn khổng lồ Meganeura ở kỷ Than Đá có sải cánh rộng tới 70cm nhờ nồng độ oxy khí quyển đạt 35%!",
  "💡 Bạn có biết? Cá mập siêu bạo chúa Megalodon có thể dài tới 18 mét và sở hữu hàm răng rộng đủ để nuốt chửng một con cá voi nhỏ!",
  "💡 Bạn có biết? Vi khuẩn lam (Cyanobacteria) cách đây 2,4 tỷ năm đã tạo ra bầu khí quyển giàu Oxy cho Trái Đất ngày nay!",
  "💡 Bạn có biết? Cá giáp Dunkleosteus không có răng thật, nhưng hai phiến xương hàm tự mài sắc của nó có thể cắt đôi lớp giáp cứng nhất!",
  "💡 Bạn có biết? Kỳ đà cổ đại Dimetrodon có chiếc buồm lưng lớn thực chất là họ hàng gần với động vật có vú hơn là khủng long!",
  "💡 Bạn có biết? Hố đen siêu khối lượng Sagittarius A* ở trung tâm Dải Ngân Hà có khối lượng gấp hơn 4 triệu lần Mặt Trời của chúng ta!"
];

const LOADING_STEPS = [
  "Đang kết nối Ngân hàng 1.000+ câu hỏi cổ sinh & vũ trụ...",
  "Đang lọc câu hỏi theo Kỷ địa chất & Chỉ mục B-Tree...",
  "Đang xáo trộn bộ đề bằng thuật toán Fisher-Yates trên RAM...",
  "Đồng bộ hóa hoàn tất! Sẵn sàng bước vào Đấu trường!"
];

// === COMPONENT CHÍNH: QUIZMODAL ===
// Component modal hiển thị hệ thống quiz (trắc nghiệm) trong game
// Props nhận vào:
// - isOpen: boolean cho biết modal có đang mở hay không
// - onClose: hàm callback để đóng modal
// - quizPoints: tổng điểm quiz hiện tại của người chơi
// - setQuizPoints: hàm cập nhật tổng điểm quiz
// - quizCreature: sinh vật đang được chọn để chơi quiz (có thể null nếu chơi toàn diện)
// - unlockedVips: mảng chứa ID các sinh vật VIP đã được mở khóa
const QuizModal = ({ isOpen, onClose, quizPoints, setQuizPoints, quizCreature, unlockedVips }) => {

  // === KHỐI STATE QUẢN LÝ TRẠNG THÁI QUIZ ===
  // mode: trạng thái hiện tại của quiz, có 4 giá trị:
  // 'menu' = màn hình chọn chế độ, 'loading' = màn hình chờ nạp câu hỏi, 'playing' = đang chơi, 'result' = kết quả
  const [mode, setMode] = useState('menu'); // 'menu' | 'loading' | 'playing' | 'result'
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [loadingFact, setLoadingFact] = useState(LOADING_FUN_FACTS[0]);

  // difficulty: độ khó hiện tại ('easy', 'medium', 'hard', 'mixup', 'rush_hour')
  const [difficulty, setDifficulty] = useState('medium'); 

  // isRushHour: boolean cho biết có đang ở chế độ Rush Hour hay không
  // Rush Hour = chế độ đặc biệt, thời gian ít, trả lời sai = game over ngay
  const [isRushHour, setIsRushHour] = useState(false);

  // questions: mảng chứa danh sách câu hỏi lấy từ API
  const [questions, setQuestions] = useState([]);

  // currentQIndex: chỉ số câu hỏi hiện tại trong mảng questions (bắt đầu từ 0)
  const [currentQIndex, setCurrentQIndex] = useState(0);
  
  // selectedOption: index đáp án người chơi đã chọn (null = chưa chọn)
  const [selectedOption, setSelectedOption] = useState(null);

  // isAnswered: boolean cho biết người chơi đã trả lời câu hỏi hiện tại chưa
  const [isAnswered, setIsAnswered] = useState(false);

  // timeLeft: số giây còn lại cho câu hỏi hiện tại (15 giây bình thường, 4 giây Rush Hour)
  const [timeLeft, setTimeLeft] = useState(15);

  // timerRef: useRef lưu ID của setInterval để có thể xóa timer khi cần
  // Dùng useRef thay vì useState vì thay đổi ref không gây re-render
  const timerRef = useRef(null);

  // earnedPoints: tổng điểm kiếm được trong lượt quiz hiện tại
  const [earnedPoints, setEarnedPoints] = useState(0);

  // correctCount: số câu trả lời đúng trong lượt quiz hiện tại
  const [correctCount, setCorrectCount] = useState(0);

  // === EFFECT: RESET KHI MỞ/ĐÓNG MODAL ===
  // useEffect chạy khi isOpen hoặc quizCreature thay đổi
  // Mục đích: reset toàn bộ trạng thái quiz khi mở modal mới
  useEffect(() => {
    if (isOpen) {
      // Khi modal mở: đặt lại về menu chọn chế độ
      setMode('menu');
      // Xóa danh sách câu hỏi cũ
      setQuestions([]);
      // Reset điểm và số câu đúng về 0
      setEarnedPoints(0);
      setCorrectCount(0);
      // Tắt chế độ Rush Hour
      setIsRushHour(false);
    } else {
      // Khi modal đóng: dừng timer đếm ngược để tránh memory leak
      clearInterval(timerRef.current);
    }
  }, [isOpen, quizCreature]); // Dependencies: chạy lại khi isOpen hoặc quizCreature thay đổi

  // === HÀM LẤY CÂU HỎI TỪ API (KÈM MÀN HÌNH CHỜ SINH ĐỘNG) ===
  // fetchQuestions: gọi API backend để lấy danh sách câu hỏi dựa trên độ khó
  // diff: string chỉ độ khó ('easy', 'medium', 'hard', 'mixup', 'rush_hour')
  const fetchQuestions = async (diff) => {
    let url = '';

    // Xây dựng URL dựa trên loại quiz (đã tối ưu số lượng câu hỏi chống lag):
    if (diff === 'mixup' || diff === 'rush_hour') {
      url = `${API_BASE}/api/quizzes/mixup?mode=${diff}`;
    } else if (!quizCreature) {
      url = `${API_BASE}/api/quizzes/all/${diff}`;
    } else {
      url = `${API_BASE}/api/quizzes/${quizCreature.id}/${diff}`;
    }

    // Kích hoạt màn hình chờ Sci-Fi để tạo sự hào hứng khi nạp ngân hàng 1.000+ câu hỏi
    setDifficulty(diff);
    setLoadingFact(LOADING_FUN_FACTS[Math.floor(Math.random() * LOADING_FUN_FACTS.length)]);
    setLoadingProgress(15);
    setLoadingStepIndex(0);
    setMode('loading');

    const progressTimer = setInterval(() => {
      setLoadingProgress((prev) => (prev < 90 ? prev + 18 : prev));
      setLoadingStepIndex((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 180);

    try {
      const startTime = Date.now();
      // Gọi API bằng fetch (phương thức GET mặc định)
      const res = await fetch(url);
      // Chuyển đổi response sang JSON
      const data = await res.json();

      // Đảm bảo hiệu ứng màn hình chờ hiển thị mượt mà tối thiểu 650ms (tránh chớp tắt gây hụt hẫng)
      const elapsed = Date.now() - startTime;
      if (elapsed < 650) {
        await new Promise((resolve) => setTimeout(resolve, 650 - elapsed));
      }

      clearInterval(progressTimer);
      setLoadingProgress(100);
      setLoadingStepIndex(LOADING_STEPS.length - 1);

      // Kiểm tra nếu không có câu hỏi nào trả về
      if (!Array.isArray(data) || data.length === 0) {
        alert("Chưa có câu hỏi cho sinh vật này ở độ khó này!");
        setMode('menu');
        return; // Dừng hàm, quay về menu
      }

      // === CẬP NHẬT STATE ĐỂ BẮT ĐẦU CHƠI ===
      setQuestions(data);         // Lưu danh sách câu hỏi
      setCurrentQIndex(0);        // Bắt đầu từ câu đầu tiên
      setMode('playing');         // Chuyển sang chế độ đang chơi
      setIsAnswered(false);       // Chưa trả lời câu đầu tiên
      setSelectedOption(null);    // Chưa chọn đáp án nào
      setEarnedPoints(0);         // Reset điểm kiếm được
      setCorrectCount(0);         // Reset số câu đúng
      
      // Thiết lập thời gian dựa trên chế độ chơi
      if (diff === 'rush_hour') {
        setIsRushHour(true);      // Bật chế độ Rush Hour
        setTimeLeft(4);           // Rush Hour: chỉ có 4 giây cho mỗi câu (rất khó!)
      } else {
        setIsRushHour(false);     // Chế độ bình thường
        setTimeLeft(15);          // Bình thường: 15 giây cho mỗi câu
      }
    } catch (err) {
      clearInterval(progressTimer);
      // Xử lý lỗi khi gọi API thất bại (mất kết nối, server lỗi, v.v.)
      console.error(err);
      alert("Lỗi khi tải câu hỏi từ máy chủ!");
      setMode('menu');
    }
  };

  // === EFFECT: HỆ THỐNG ĐẾM NGƯỢC THỜI GIAN (TIMER) ===
  // useEffect này quản lý đồng hồ đếm ngược cho mỗi câu hỏi
  useEffect(() => {
    // Điều kiện chạy timer: đang ở chế độ playing, chưa trả lời, còn thời gian
    if (mode === 'playing' && !isAnswered && timeLeft > 0) {
      // setInterval: gọi hàm callback mỗi 1000ms (1 giây)
      // Mỗi giây giảm timeLeft đi 1
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1); // prev => prev - 1: dùng functional update để đảm bảo giá trị chính xác
      }, 1000);
    } else if (timeLeft === 0 && !isAnswered && mode === 'playing') {
      // HẾT GIỜ: tự động đánh dấu là đã trả lời (nhưng sai vì không chọn gì)
      setIsAnswered(true);
      setSelectedOption(-1);      // -1 = không chọn đáp án nào (hết giờ)
      if (isRushHour) {
        // Trong Rush Hour: hết giờ = game over, chuyển sang kết quả sau 1.5 giây
        setTimeout(() => setMode('result'), 1500);
      }
      // Trong chế độ bình thường: hết giờ chỉ hiện đáp án đúng, người chơi bấm "Câu tiếp theo"
    }
    // Cleanup function: xóa interval khi effect chạy lại hoặc component unmount
    // Rất quan trọng để tránh memory leak (bộ nhớ bị rò rỉ)
    return () => clearInterval(timerRef.current);
  }, [mode, isAnswered, timeLeft]); // Dependencies: chạy lại khi 1 trong 3 giá trị này thay đổi

  // === HÀM XỬ LÝ KHI NGƯỜI CHƠI CHỌN ĐÁP ÁN ===
  // handleAnswer: được gọi khi người chơi click vào một lựa chọn
  // index: vị trí đáp án trong mảng options (0, 1, 2, hoặc 3)
  const handleAnswer = (index) => {
    // Nếu đã trả lời rồi thì không cho chọn lại (tránh gian lận)
    if (isAnswered) return;
    
    // Lưu đáp án đã chọn để hiển thị highlight
    setSelectedOption(index);
    // Đánh dấu là đã trả lời
    setIsAnswered(true);
    // Dừng timer đếm ngược vì đã có câu trả lời
    clearInterval(timerRef.current);

    // Lấy câu hỏi hiện tại từ mảng
    const currentQuestion = questions[currentQIndex];

    // === KIỂM TRA ĐÁP ÁN ĐÚNG ===
    if (index === currentQuestion.correctAnswer) {
      // Tăng số câu đúng lên 1
      setCorrectCount(prev => prev + 1);

      // === HỆ THỐNG TÍNH ĐIỂM THEO ĐỘ KHÓ ===
      // Mỗi độ khó có số điểm thưởng khác nhau
      let pts = 10;                          // Điểm mặc định
      if (difficulty === 'easy') pts = 10;   // Dễ: 10 điểm (ít nhất vì dễ)
      if (difficulty === 'medium') pts = 15; // Trung bình: 15 điểm
      if (difficulty === 'hard') pts = 30;   // Khó: 30 điểm (nhiều nhất vì khó)
      if (difficulty === 'mixup') pts = 20;  // Hỗn hợp: 20 điểm
      if (isRushHour) pts = 15;              // Rush Hour: 15 điểm (bù lại thời gian ít)

      // Cộng điểm vào tổng điểm quiz
      const newTotal = quizPoints + pts;
      setQuizPoints(newTotal);               // Cập nhật state cha (tổng điểm toàn game)
      setEarnedPoints(prev => prev + pts);   // Cập nhật điểm kiếm được lượt này

      // Lưu điểm vào localStorage để giữ lại khi đóng/mở trình duyệt
      // localStorage: bộ nhớ cục bộ trên trình duyệt, dữ liệu tồn tại vĩnh viễn
      localStorage.setItem('evolife_quiz_points', newTotal.toString());

      // === XỬ LÝ ĐẶC BIỆT CHO RUSH HOUR ===
      if (isRushHour) {
        // Trả lời đúng trong Rush Hour: cộng thêm 4 giây vào thời gian còn lại
        // Đây là cơ chế "sống sót" - bạn phải trả lời đúng liên tục để không hết giờ
        setTimeLeft(prev => prev + 4); // Cộng dồn 4 giây (không reset về 4)

        // Tự động chuyển sang câu tiếp theo sau 0.8 giây (nhanh hơn chế độ thường)
        setTimeout(() => {
          if (currentQIndex + 1 < questions.length) {
            // Còn câu hỏi: chuyển sang câu tiếp
            setCurrentQIndex(prev => prev + 1);
            setIsAnswered(false);       // Reset trạng thái trả lời
            setSelectedOption(null);    // Reset đáp án đã chọn
          } else {
            // Hết câu hỏi: chuyển sang màn hình kết quả
            setMode('result');
          }
        }, 800); // 800ms = 0.8 giây, tạo cảm giác nhanh và khẩn trương
      }
      // Chế độ thường: không tự chuyển câu, phải bấm nút "Câu tiếp theo"
    } else {
      // === TRẢ LỜI SAI ===
      if (isRushHour) {
        // Rush Hour: sai = game over ngay lập tức (không có cơ hội thứ 2)
        // Chờ 1.5 giây để người chơi thấy đáp án đúng, rồi chuyển sang kết quả
        setTimeout(() => setMode('result'), 1500);
      }
      // Chế độ thường: sai không sao, vẫn tiếp tục, chỉ không được điểm
    }
  };

  // === HÀM CHUYỂN CÂU TIẾP THEO (CHẾ ĐỘ THƯỜNG) ===
  // nextQuestion: được gọi khi người chơi bấm nút "Câu tiếp theo" (chỉ ở chế độ thường)
  const nextQuestion = () => {
    // Kiểm tra còn câu hỏi tiếp không
    if (currentQIndex + 1 < questions.length) {
      // Chuyển sang câu tiếp theo
      setCurrentQIndex(prev => prev + 1);
      setIsAnswered(false);       // Reset trạng thái đã trả lời
      setSelectedOption(null);    // Reset đáp án đã chọn
      if (!isRushHour) {
        setTimeLeft(15);          // Reset timer về 15 giây (chỉ ở chế độ thường)
      }
    } else {
      // Hết câu hỏi: chuyển sang màn hình kết quả
      setMode('result');
    }
  };

  // === GUARD CLAUSE: ẨN MODAL NẾU KHÔNG MỞ ===
  // Nếu isOpen = false, component không render gì cả (trả về null)
  if (!isOpen) return null;

  // === PHẦN RENDER GIAO DIỆN (JSX) ===
  return (
    // === OVERLAY NỀN TỐI ===
    // fixed inset-0: phủ toàn màn hình
    // z-[110]: z-index cao để đè lên các phần tử khác
    // backdrop-blur-md: làm mờ nền phía sau (hiệu ứng kính mờ)
    // bg-black/80: nền đen với 80% opacity
    <div className="fixed inset-0 z-[110] backdrop-blur-md bg-black/80 flex items-center justify-center p-4">
      {/* === KHUNG MODAL CHÍNH === */}
      {/* max-w-2xl: chiều rộng tối đa ~672px */}
      {/* bg-sciDark/90: màu nền khoa học viễn tưởng (custom color) với 90% opacity */}
      {/* backdrop-blur-xl: hiệu ứng kính mờ mạnh */}
      {/* border-neonCyan/50: viền màu cyan neon với 50% opacity */}
      {/* shadow-[...]: bóng đổ phát sáng cyan, tạo hiệu ứng hologram */}
      {/* animate-fade-in-up: animation xuất hiện từ dưới lên (custom animation) */}
      <div className="relative w-full max-w-2xl bg-sciDark/90 backdrop-blur-xl border border-neonCyan/50 shadow-[0_0_30px_rgba(0,245,255,0.2)] rounded-2xl flex flex-col overflow-hidden animate-fade-in-up">
        
        {/* === NÚT ĐÓNG MODAL (X) === */}
        {/* absolute top-4 right-4: đặt ở góc trên phải */}
        {/* onClick={onClose}: gọi hàm đóng modal từ component cha */}
        <button onClick={onClose} className="absolute top-4 right-4 text-neonCyan hover:text-white z-10">
          {/* SVG icon hình chữ X để đóng */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {/* Hai đường gạch chéo tạo thành hình X */}
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* === HEADER: TIÊU ĐỀ VÀ ĐIỂM === */}
        {/* bg-gradient-to-r: gradient ngang từ trái sang phải */}
        {/* from-sciDark via-neonCyan/20 to-sciDark: gradient tối → xanh nhạt → tối */}
        <div className="bg-gradient-to-r from-sciDark via-neonCyan/20 to-sciDark p-4 border-b border-neonCyan/30 flex justify-between items-center">
          {/* Tiêu đề quiz - font Orbitron (font khoa học viễn tưởng) */}
          {/* drop-shadow: hiệu ứng phát sáng chữ */}
          <span className="text-neonCyan font-orbitron font-bold text-2xl drop-shadow-[0_0_5px_rgba(0,245,255,0.8)]">
            {/* Hiển thị tên sinh vật bên cạnh nếu đã chọn, hoặc TOÀN DIỆN */}
            EVO QUIZ {quizCreature ? `- ${quizCreature.name_vn}` : 'TOÀN DIỆN'}
          </span>
          {/* Hiển thị tổng điểm quiz của người chơi */}
          <div className="pr-8 text-right">
            <p className="text-gray-400 text-xs font-exo uppercase">Điểm của bạn</p>
            {/* Điểm quiz hiển thị bằng font Orbitron, màu tím neon */}
            <p className="text-neonPurple font-orbitron font-bold text-xl">{quizPoints}</p>
          </div>
        </div>

        {/* === NỘI DUNG CHÍNH CỦA MODAL === */}
        {/* min-h-[400px]: chiều cao tối thiểu 400px */}
        <div className="p-6 md:p-8 min-h-[400px] flex flex-col">

          {/* ============================================ */}
          {/* === MÀN HÌNH CHỌN CHẾ ĐỘ (mode='menu') === */}
          {/* ============================================ */}
          {/* Conditional rendering: chỉ hiển thị khi mode === 'menu' */}
          {mode === 'menu' && (
            <div className="flex-1 flex flex-col items-center justify-center gap-4">
              {/* Tiêu đề chọn chế độ */}
              <h2 className="text-white font-exo text-xl mb-4">CHỌN CHẾ ĐỘ CHƠI</h2>
              
              {/* === ĐIỀU KIỆN HIỂN THỊ NÚT ĐỘ KHÓ === */}
              {quizCreature && quizCreature.isVip && (!unlockedVips || !unlockedVips.includes(quizCreature.id)) ? (
                // TRƯỜNG HỢP: Sinh vật VIP chưa mở khóa → hiển thị cảnh báo
                <div className="text-center p-6 bg-red-500/20 border border-red-500 rounded-xl max-w-md">
                  <h3 className="text-red-400 font-orbitron font-bold text-xl mb-2">🔒 SINH VẬT ĐÃ BỊ KHÓA</h3>
                  <p className="text-gray-300 font-exo text-sm">Bạn phải mở khóa sinh vật VIP này trong Cửa Hàng (Store) trước khi có thể tham gia Quiz của nó.</p>
                </div>
              ) : (
                // TRƯỜNG HỢP: Sinh vật thường hoặc chơi toàn diện → hiển thị 3 nút độ khó
                <>
                  {/* Nút DỄ: nền xanh lá, +10 điểm mỗi câu đúng */}
                  <button onClick={() => fetchQuestions('easy')} className="w-64 py-3 bg-green-500/20 border border-green-500 text-green-400 font-orbitron font-bold rounded hover:bg-green-500 hover:text-white transition-all">DỄ (+10 ĐIỂM)</button>
                  {/* Nút TRUNG BÌNH: nền vàng, +15 điểm mỗi câu đúng */}
                  <button onClick={() => fetchQuestions('medium')} className="w-64 py-3 bg-yellow-500/20 border border-yellow-500 text-yellow-400 font-orbitron font-bold rounded hover:bg-yellow-500 hover:text-white transition-all">TRUNG BÌNH (+15 ĐIỂM)</button>
                  {/* Nút KHÓ: nền đỏ, +30 điểm mỗi câu đúng (thưởng cao nhất) */}
                  <button onClick={() => fetchQuestions('hard')} className="w-64 py-3 bg-red-500/20 border border-red-500 text-red-400 font-orbitron font-bold rounded hover:bg-red-500 hover:text-white transition-all">KHÓ (+30 ĐIỂM)</button>
                </>
              )}
              
              {/* === NÚT CHẾ ĐỘ ĐẶC BIỆT (luôn hiển thị) === */}
              {/* MIX UP: câu hỏi random từ nhiều sinh vật, +20 điểm */}
              <button onClick={() => fetchQuestions('mixup')} className="w-64 py-3 bg-purple-500/20 border border-purple-500 text-purple-400 font-orbitron font-bold rounded hover:bg-purple-500 hover:text-white transition-all">MIX UP (+20 ĐIỂM)</button>
              {/* RUSH HOUR: chế độ tốc độ, 4 giây/câu, sai = game over, có animate-pulse nhấp nháy */}
              <button onClick={() => fetchQuestions('rush_hour')} className="w-64 py-3 bg-orange-500/20 border border-orange-500 text-orange-400 font-orbitron font-bold rounded hover:bg-orange-500 hover:text-white transition-all animate-pulse">RUSH HOUR ⚡</button>
            </div>
          )}

          {/* ===================================================== */}
          {/* === MÀN HÌNH CHỜ NẠP CÂU HỎI (mode='loading') === */}
          {/* ===================================================== */}
          {mode === 'loading' && (
            <div className="flex-1 flex flex-col items-center justify-center gap-6 py-6 text-center">
              {/* Vòng xoay Radar / Quỹ đạo Sci-Fi */}
              <div className="relative w-24 h-24 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-neonCyan/20"></div>
                <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-neonCyan border-r-neonPurple animate-spin"></div>
                <div className="w-14 h-14 rounded-full bg-neonCyan/10 border border-neonCyan/40 flex items-center justify-center shadow-[0_0_20px_rgba(0,245,255,0.4)]">
                  <span className="text-neonCyan font-orbitron font-bold text-sm">{loadingProgress}%</span>
                </div>
              </div>

              {/* Trạng thái tiến trình nạp câu hỏi từ Server */}
              <div className="space-y-2 max-w-md w-full">
                <h3 className="text-neonCyan font-orbitron font-bold text-lg tracking-wider uppercase animate-pulse">
                  Đang Khởi Tạo Đấu Trường Tri Thức
                </h3>
                <p className="text-gray-300 font-exo text-sm min-h-[20px]">
                  {LOADING_STEPS[loadingStepIndex]}
                </p>

                {/* Thanh Progress Bar */}
                <div className="w-full h-2.5 bg-black/60 border border-neonCyan/30 rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-neonCyan via-neonPurple to-neonCyan rounded-full transition-all duration-200"
                    style={{ width: `${loadingProgress}%` }}
                  />
                </div>
              </div>

              {/* Hộp "Sự thật thú vị" giữ hứng thú cho người chơi */}
              <div className="mt-2 p-4 bg-neonPurple/10 border border-neonPurple/40 rounded-xl max-w-lg shadow-[0_0_15px_rgba(188,19,254,0.15)]">
                <p className="text-neonPurple font-orbitron text-xs font-bold uppercase tracking-wider mb-1">
                  ⚡ Góc Khám Phá Cổ Sinh & Vũ Trụ
                </p>
                <p className="text-gray-200 font-exo text-sm leading-relaxed">
                  {loadingFact}
                </p>
              </div>
            </div>
          )}

          {/* ============================================== */}
          {/* === MÀN HÌNH CHƠI QUIZ (mode='playing') === */}
          {/* ============================================== */}
          {/* Hiển thị khi mode === 'playing' VÀ có câu hỏi */}
          {mode === 'playing' && questions.length > 0 && (
            <div className="flex-1 flex flex-col">
              {/* === THANH TRẠNG THÁI: SỐ CÂU + TIMER === */}
              <div className="flex justify-between items-center mb-6">
                {/* Hiển thị câu hỏi hiện tại / tổng số câu (ví dụ: "Câu hỏi 3/10") */}
                <span className="text-gray-400 font-exo">Câu hỏi {currentQIndex + 1}/{questions.length}</span>
                {/* Timer đếm ngược: đổi màu đỏ và nhấp nháy khi còn <= 5 giây */}
                <span className={`font-orbitron font-bold text-2xl ${timeLeft <= 5 ? 'text-red-500 animate-pulse' : 'text-neonCyan'}`}>
                  ⏳ {timeLeft}s
                </span>
              </div>

              {/* === NỘI DUNG CÂU HỎI === */}
              {/* leading-relaxed: khoảng cách dòng rộng, dễ đọc */}
              <h3 className="text-white font-exo text-lg md:text-xl font-bold leading-relaxed mb-8">
                {/* Lấy nội dung câu hỏi từ mảng questions dựa trên index hiện tại */}
                {questions[currentQIndex].question}
              </h3>

              {/* === DANH SÁCH ĐÁP ÁN === */}
              {/* Grid 1 cột trên mobile, 2 cột trên desktop (md:grid-cols-2) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Duyệt qua mảng options của câu hỏi hiện tại */}
                {questions[currentQIndex].options.map((opt, idx) => {
                  // === LOGIC HIỂN THỊ MÀU ĐÁP ÁN ===
                  // Mặc định: viền cyan, chữ xám, hover đổi màu
                  let btnStyle = "bg-sciDark border-neonCyan/30 text-gray-300 hover:border-neonCyan hover:text-neonCyan hover:bg-neonCyan/10";
                  
                  if (isAnswered) {
                    // Sau khi trả lời:
                    // - Đáp án đúng: nền xanh lá + viền xanh lá
                    if (idx === questions[currentQIndex].correctAnswer) btnStyle = "bg-green-500/20 border-green-500 text-green-400";
                    // - Đáp án người chơi chọn (nếu sai): nền đỏ + viền đỏ
                    else if (idx === selectedOption) btnStyle = "bg-red-500/20 border-red-500 text-red-400";
                    // - Các đáp án khác: mờ đi
                    else btnStyle = "opacity-50 border-gray-700";
                  }

                  return (
                    // Nút đáp án: disabled khi đã trả lời (không cho click lại)
                    <button key={idx} disabled={isAnswered} onClick={() => handleAnswer(idx)} className={`p-4 border rounded-xl font-exo text-left transition-all ${btnStyle}`}>
                      {/* Hiển thị nội dung đáp án */}
                      {opt}
                    </button>
                  );
                })}
              </div>

              {/* === PHẦN GIẢI THÍCH + NÚT CÂU TIẾP (CHỈ CHẾ ĐỘ THƯỜNG) === */}
              {/* Chỉ hiển thị khi đã trả lời VÀ không phải Rush Hour */}
              {/* Rush Hour không hiện giải thích vì quá nhanh, cần chuyển câu ngay */}
              {isAnswered && !isRushHour && (
                <div className="mt-8 p-4 bg-black/40 border border-neonPurple/30 rounded-xl">
                  {/* Hiển thị giải thích đáp án đúng (từ API trả về) */}
                  <p className="text-gray-300 font-exo text-sm"><span className="text-neonPurple font-bold">Giải thích: </span>{questions[currentQIndex].explanation}</p>
                  {/* Nút chuyển sang câu tiếp theo, float-right để nằm bên phải */}
                  <button onClick={nextQuestion} className="mt-4 px-6 py-2 bg-neonCyan/20 border border-neonCyan text-neonCyan font-orbitron font-bold rounded float-right">CÂU TIẾP THEO ⏭</button>
                </div>
              )}
            </div>
          )}

          {/* ============================================ */}
          {/* === MÀN HÌNH KẾT QUẢ (mode='result') === */}
          {/* ============================================ */}
          {mode === 'result' && (
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              {/* Tiêu đề KẾT THÚC */}
              <h2 className="text-3xl font-orbitron font-bold text-neonCyan">KẾT THÚC!</h2>
              {/* Hiển thị số câu đúng / tổng số câu */}
              <p className="text-xl text-white font-exo">Bạn đã trả lời đúng <span className="text-green-400 font-bold">{correctCount}/{questions.length}</span> câu!</p>
              {/* Hiển thị tổng điểm kiếm được trong lượt quiz này */}
              <p className="text-xl text-white font-exo">Bạn đã kiếm được <span className="text-neonPurple font-bold">{earnedPoints}</span> điểm.</p>
              {/* Nút chơi lại: quay về menu chọn chế độ */}
              <button onClick={() => setMode('menu')} className="mt-4 px-8 py-3 bg-neonCyan text-black font-orbitron font-bold rounded hover:bg-white transition-all">CHƠI LẠI</button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

// Export component để các file khác có thể import và sử dụng
export default QuizModal;
