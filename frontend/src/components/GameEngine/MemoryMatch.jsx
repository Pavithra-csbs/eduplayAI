import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { HelpCircle } from 'lucide-react';

const CardStyles = () => (
    <style dangerouslySetInnerHTML={{
        __html: `
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { 
            backface-visibility: hidden; 
            -webkit-backface-visibility: hidden; 
        }
        .rotate-y-180 { transform: rotateY(180deg); }
    `}} />
);

const MemoryMatch = ({ data, onComplete }) => {
    const [cards, setCards] = useState([]);
    const [flipped, setFlipped] = useState([]);
    const [solved, setSolved] = useState([]);
    const [disabled, setDisabled] = useState(false);

    useEffect(() => {
        const pairs = data?.pairs || data?.matching_game || [];
        if (pairs.length === 0) return;

        const allCards = [];

        pairs.forEach((pair, idx) => {
            const term = pair.term || pair.item || "Unknown Term";
            const def = pair.definition || pair.match || "Unknown Definition";
            allCards.push({ id: idx * 2, content: term, matchId: idx, type: 'term' });
            allCards.push({ id: idx * 2 + 1, content: def, matchId: idx, type: 'def' });
        });

        setCards(allCards.sort(() => Math.random() - 0.5));
    }, [data]);

    const handleCardClick = (id) => {
        if (disabled || flipped.includes(id) || solved.includes(id)) return;

        if (flipped.length === 1) {
            setFlipped([...flipped, id]);
            setDisabled(true);

            const firstCard = cards.find(c => c.id === flipped[0]);
            const secondCard = cards.find(c => c.id === id);

            if (firstCard.matchId === secondCard.matchId) {
                setSolved([...solved, flipped[0], id]);
                setFlipped([]);
                setDisabled(false);

                if (solved.length + 2 === cards.length) {
                    onComplete(100);
                }
            } else {
                setTimeout(() => {
                    setFlipped([]);
                    setDisabled(false);
                }, 1000);
            }
        } else {
            setFlipped([id]);
        }
    };

    return (
        <div className="p-8 space-y-6">
            <CardStyles />
            <div className="text-center">
                <h3 className="text-2xl font-black font-display text-slate-800">Memory Match</h3>
                <p className="text-slate-500 font-medium">Match the terms with their definitions!</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
                {cards.map((card) => {
                    const isFlipped = flipped.includes(card.id) || solved.includes(card.id);
                    const isSolved = solved.includes(card.id);

                    return (
                        <motion.div
                            key={card.id}
                            whileHover={!isFlipped ? { scale: 1.05, y: -5 } : {}}
                            onClick={() => handleCardClick(card.id)}
                            className={`aspect-[4/3] cursor-pointer relative perspective-1000`}
                        >
                            <motion.div
                                initial={false}
                                animate={{ rotateY: isFlipped ? 180 : 0 }}
                                transition={{ duration: 0.6, type: 'spring', stiffness: 260, damping: 20 }}
                                className="w-full h-full relative preserve-3d shadow-xl rounded-2xl"
                            >
                                {/* Front (Hidden) */}
                                <div className="absolute inset-0 backface-hidden bg-gradient-to-br from-primary-400 to-secondary-500 flex items-center justify-center text-white rounded-2xl p-4">
                                    <HelpCircle size={40} strokeWidth={3} className="opacity-50" />
                                </div>

                                {/* Back (Revealed) */}
                                <div className="absolute inset-0 backface-hidden bg-white border-4 border-slate-200 flex items-center justify-center text-center p-4 rounded-2xl rotate-y-180 text-sm font-black text-primary-600 shadow-inner overflow-hidden break-words">
                                    <span className="z-10">{card.content || "???"}</span>
                                    {isSolved && (
                                        <div className="absolute top-2 right-2 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm" />
                                    )}
                                </div>
                            </motion.div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
};

export default MemoryMatch;
