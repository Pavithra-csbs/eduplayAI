import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

const QuizGame = ({ data, onComplete }) => {
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isCorrect, setIsCorrect] = useState(null);
    const [correctAnswers, setCorrectAnswers] = useState(0);
    const [showFeedback, setShowFeedback] = useState(false);

    const questions = data?.questions || [];
    const currentQ = questions[currentQuestion];

    if (questions.length === 0) {
        return <div className="p-10 text-center text-slate-500 font-bold">No questions available for this quiz.</div>;
    }

    const handleOptionClick = (option) => {
        if (showFeedback) return;

        setSelectedOption(option);
        const correct = option === currentQ.answer;
        setIsCorrect(correct);
        setShowFeedback(true);

        if (correct) {
            setCorrectAnswers(prev => prev + 1);
        }
    };

    const nextQuestion = () => {
        if (currentQuestion + 1 < questions.length) {
            setCurrentQuestion(prev => prev + 1);
            setSelectedOption(null);
            setIsCorrect(null);
            setShowFeedback(false);
        } else {
            // Game Over
            const finalScore = Math.round((correctAnswers / questions.length) * 100);
            onComplete(finalScore);
        }
    };

    return (
        <div className="p-10 space-y-8 min-h-[500px] flex flex-col justify-between">
            {/* Progress Header */}
            <div className="flex items-center justify-between text-sm font-bold text-slate-400">
                <span>QUESTION {currentQuestion + 1} OF {questions.length}</span>
                <div className="flex gap-1">
                    {questions.map((_, i) => (
                        <div
                            key={i}
                            className={`h-2 w-8 rounded-full transition-colors ${i < currentQuestion ? 'bg-primary-500' : i === currentQuestion ? 'bg-primary-200' : 'bg-slate-100'
                                }`}
                        />
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={currentQuestion}
                    initial={{ x: 20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -20, opacity: 0 }}
                    className="space-y-8 flex-1"
                >
                    <h3 className="text-3xl font-display font-black text-slate-800 text-center px-4 leading-tight">
                        {currentQ.question}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {currentQ.options.map((option, idx) => (
                            <motion.button
                                key={idx}
                                whileHover={!showFeedback ? { scale: 1.02 } : {}}
                                whileTap={!showFeedback ? { scale: 0.98 } : {}}
                                onClick={() => handleOptionClick(option)}
                                disabled={showFeedback}
                                className={`p-6 rounded-2xl text-lg font-bold text-left border-4 transition-all duration-200 flex items-center justify-between ${showFeedback
                                    ? option === currentQ.answer
                                        ? 'bg-green-50 border-green-500 text-green-700'
                                        : option === selectedOption
                                            ? 'bg-red-50 border-red-500 text-red-700'
                                            : 'bg-white border-slate-100 text-slate-400'
                                    : 'bg-white border-slate-100 text-slate-700 hover:border-primary-200 hover:bg-primary-50'
                                    }`}
                            >
                                <span>{option}</span>
                                {showFeedback && option === currentQ.answer && <CheckCircle2 className="text-green-500" />}
                                {showFeedback && option === selectedOption && option !== currentQ.answer && <XCircle className="text-red-500" />}
                            </motion.button>
                        ))}
                    </div>
                </motion.div>
            </AnimatePresence>

            <div className="flex justify-center pt-4">
                {showFeedback ? (
                    <motion.button
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        onClick={nextQuestion}
                        className="btn btn-primary px-12 py-4 shadow-primary-200"
                    >
                        {currentQuestion + 1 === questions.length ? 'Finish Results' : 'Next Question'}
                        <ArrowRight size={20} />
                    </motion.button>
                ) : (
                    <div className="h-14" /> // Placeholder to keep layout stable
                )}
            </div>
        </div>
    );
};

export default QuizGame;
