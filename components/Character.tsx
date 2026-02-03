
import React from 'react';
import { ExpressionType } from '../types';
import { getExpression } from '../utils/moodHelpers';

interface CharacterProps {
  score: number;
  size?: number;
  color?: string;
  isStatic?: boolean;
}

const Character: React.FC<CharacterProps> = ({ score, size = 120, color = '#333', isStatic = false }) => {
  const expression = getExpression(score);

  const renderFace = () => {
    const eyeColor = "#222";
    switch (expression) {
      case ExpressionType.RESIGNED: // 슬픈/우는 (파랑)
        return (
          <g>
            <circle cx="38" cy="48" r="2.5" fill={eyeColor} />
            <circle cx="62" cy="48" r="2.5" fill={eyeColor} />
            <path d="M42 68 Q50 62 58 68" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M68 55 Q70 65 65 65" stroke="#3B82F6" strokeWidth="2" fill="none" strokeLinecap="round" /> {/* Tear */}
          </g>
        );
      case ExpressionType.IRRITATED: // 예민한/우울한 (보라)
        return (
          <g>
            <path d="M35 45 L42 48" stroke={eyeColor} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M65 45 L58 48" stroke={eyeColor} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M45 68 Q50 68 55 68" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        );
      case ExpressionType.CALM: // 무표정 (회색/연두)
        return (
          <g>
            <circle cx="40" cy="48" r="2" fill={eyeColor} />
            <circle cx="60" cy="48" r="2" fill={eyeColor} />
            <path d="M45 65 L55 65" stroke={eyeColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        );
      case ExpressionType.JOYFUL: // 미소 (초록)
        return (
          <g>
            <circle cx="38" cy="45" r="2.5" fill={eyeColor} />
            <circle cx="62" cy="45" r="2.5" fill={eyeColor} />
            <path d="M40 65 Q50 72 60 65" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        );
      case ExpressionType.EXCITED: // 행복 (노랑)
        return (
          <g>
            <path d="M32 48 Q38 40 44 48" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M56 48 Q62 40 68 48" stroke={eyeColor} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M38 65 Q50 82 62 65" stroke={eyeColor} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </g>
        );
    }
  };

  // Wobbly, hand-drawn circle path
  const blobPath = "M50 5C25 5 5 25 5 50C5 75 25 95 50 95C75 95 95 75 95 50C95 25 75 5 50 5Z";
  // Slightly irregular version
  const wobblyPath = "M52 4.5C26 3 6 23 4 50C2 77 24 97 50 95.5C76 94 97 74 96 50C95 26 78 6 52 4.5Z";

  return (
    <div 
      className={`relative flex items-center justify-center transition-all duration-700 ease-out transform ${!isStatic ? 'animate-float' : ''}`} 
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full blob-shadow">
        <path 
          d={isStatic ? blobPath : wobblyPath} 
          fill={color}
          stroke={color}
          strokeWidth="1"
          strokeOpacity="0.1"
          className="transition-all duration-700"
        />
        {/* Face */}
        <g className="opacity-90">
          {renderFace()}
        </g>
      </svg>
    </div>
  );
};

export default Character;
