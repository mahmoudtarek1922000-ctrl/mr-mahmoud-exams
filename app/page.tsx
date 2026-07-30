"use client";
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

// الربط بقاعدة البيانات
const supabase = createClient(
  'https://xcalcyjsnwruiwsplbvn.supabase.co', 
  'sb_publishable_xE0hPzCdXiqU80NGt-xDvQ_25AqRkKc'
);

export default function Home() {
  const [step, setStep] = useState<string>('login'); 
  const [studentId, setStudentId] = useState<any>(null);
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [grade, setGrade] = useState<string>('');
  
  const [questions, setQuestions] = useState<any[]>([]);
  const [userAnswers, setUserAnswers] = useState<any>({});
  const [timeLeft, setTimeLeft] = useState<number>(20 * 60); 
  const [score, setScore] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const handleStartExam = async () => {
    if (!name || !phone || !grade) {
      alert("من فضلك املأ جميع البيانات!");
      return;
    }

    setLoading(true);

    const { data: student, error } = await supabase
      .from('students')
      .insert([{ full_name: name, parent_phone: phone, grade_level: grade }])
      .select()
      .single();

    if (error) {
      alert("حدث خطأ أثناء التسجيل");
      setLoading(false);
      return;
    }
    setStudentId(student.id);

    const { data: qData } = await supabase
      .from('questions')
      .select('*')
      .eq('grade_level', grade)
      .limit(10); 

    const { data: errorData } = await supabase
      .from('student_answers')
      .select('question_id')
      .eq('is_correct', false);

    const counts: any = {};
    errorData?.forEach((item) => {
      counts[item.question_id] = (counts[item.question_id] || 0) + 1;
    });
    
    const topErrorIds = Object.entries(counts)
      .sort((a: any, b: any) => b[1] - a[1])
      .slice(0, 3)
      .map((item) => item[0]);

    const { data: cumulativeData } = await supabase
      .from('questions')
      .select('*')
      .in('id', topErrorIds);

    const allQuestions = [...(qData || []), ...(cumulativeData || [])];
    
    setQuestions(allQuestions);
    setStep('exam');
    setLoading(false);
  };

  useEffect(() => {
    if (step !== 'exam') return;
    if (timeLeft <= 0) { handleSubmitExam(); return; }
    const timer = setInterval(() => { setTimeLeft((prev) => prev - 1); }, 1000);
    return () => clearInterval(timer);
  }, [step, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleSubmitExam = async () => {
    setLoading(true);
    let calculatedScore = 0;
    const answerRecords: any[] = []; 

    questions.forEach((q) => {
      const selectedOption = userAnswers[q.id];
      const isCorrect = selectedOption === q.correct_answer;
      if (isCorrect) calculatedScore += 1;
      answerRecords.push({
        student_id: studentId,
        question_id: q.id,
        selected_option: selectedOption || 'none',
        is_correct: isCorrect
      });
    });

    await supabase.from('students').update({ score: calculatedScore }).eq('id', studentId);
    await supabase.from('student_answers').insert(answerRecords);

    setScore(calculatedScore);
    setStep('result');
    setLoading(false);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8 font-sans">
      {/* هيدر الصفحة */}
      <header className="text-center mb-8">
        <h1 className="text-3xl font-bold text-blue-900">Mr. Mahmoud Tarek</h1>
        <p className="text-gray-600 mt-2">Exams Platform</p>
      </header>

      <main className="max-w-3xl mx-auto">
        {step === 'login' && (
          <div className="bg-white p-8 md:p-10 rounded-3xl shadow-xl border border-blue-100">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">تسجيل دخول الامتحان</h2>
            <div className="space-y-4">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم الطالب" className="w-full p-4 border rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-400 outline-none" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم واتساب ولي الأمر" className="w-full p-4 border rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-400 outline-none" />
              <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full p-4 border rounded-xl bg-gray-50 focus:ring-2 focus:ring-blue-400 outline-none">
                <option value="">اختر المرحلة...</option>
                <option value="prep1">الصف الأول الإعدادي</option>
                <option value="prep2">الصف الثاني الإعدادي</option>
                <option value="prep3">الصف الثالث الإعدادي</option>
              </select>
              <button onClick={handleStartExam} disabled={loading} className="w-full font-bold py-4 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition duration-300">
                {loading ? "جاري التحميل..." : "بدء الامتحان"}
              </button>
            </div>
          </div>
        )}

        {step === 'exam' && (
          <div className="bg-white p-6 md:p-10 rounded-3xl shadow-xl border border-blue-100">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
              <h2 className="text-xl font-bold text-gray-800">الامتحان الإلكتروني</h2>
              <div className="bg-red-50 text-red-600 font-bold px-6 py-2 rounded-full border border-red-200">
                ⏱️ {formatTime(timeLeft)}
              </div>
            </div>
            
            <div className="space-y-8">
              {questions.map((q, idx) => (
                <div key={q.id} className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                  <h3 className="font-semibold text-gray-800 mb-4">{idx + 1}. {q.question}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {['a', 'b', 'c', 'd'].map((opt) => (
                      <label key={opt} className={`p-4 rounded-xl border-2 cursor-pointer transition ${userAnswers[q.id] === opt ? 'bg-blue-50 border-blue-500' : 'bg-white border-gray-200 hover:border-blue-200'}`}>
                        <input type="radio" className="hidden" name={`q-${q.id}`} onChange={() => setUserAnswers({...userAnswers, [q.id]: opt})} /> 
                        <span className="text-gray-700">{q[`option_${opt}`]}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button onClick={handleSubmitExam} className="w-full mt-8 py-4 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition">إنهاء الامتحان</button>
          </div>
        )}

        {step === 'result' && (
          <div className="bg-white p-10 rounded-3xl shadow-xl text-center border border-blue-100">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">تم إنهاء الامتحان!</h2>
            <p className="text-gray-600 mb-4">نتيجتك هي</p>
            <div className="text-6xl font-extrabold text-blue-600 mb-8">{score} / {questions.length}</div>
            <button onClick={() => window.location.reload()} className="text-blue-600 underline">إعادة تحميل الصفحة</button>
          </div>
        )}
      </main>
    </div>
  );
}