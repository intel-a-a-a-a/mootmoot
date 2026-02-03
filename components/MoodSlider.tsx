
import React from 'react';
import { MIN_SCORE, MAX_SCORE } from '../constants';

interface MoodSliderProps {
  value: number;
  onChange: (val: number) => void;
  accentColor: string;
}

const MoodSlider: React.FC<MoodSliderProps> = ({ value, onChange, accentColor }) => {
  return (
    <div className="w-full px-4 py-8">
      <div className="relative h-12 flex items-center">
        <input
          type="range"
          min={MIN_SCORE}
          max={MAX_SCORE}
          step="0.1"
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full h-3 bg-gray-200 rounded-full appearance-none cursor-pointer focus:outline-none"
          style={{
             background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${(value - 1) / 9 * 100}%, #e5e7eb ${(value - 1) / 9 * 100}%, #e5e7eb 100%)`
          }}
        />
        <style>{`
          input[type='range']::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 32px;
            height: 32px;
            background: white;
            border: 4px solid ${accentColor};
            border-radius: 50%;
            cursor: pointer;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
            transition: border-color 0.2s;
          }
          input[type='range']::-moz-range-thumb {
            width: 32px;
            height: 32px;
            background: white;
            border: 4px solid ${accentColor};
            border-radius: 50%;
            cursor: pointer;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
            transition: border-color 0.2s;
          }
        `}</style>
      </div>
      <div className="flex justify-between mt-2 text-sm font-medium text-gray-400">
        <span>1.0</span>
        <span>5.5</span>
        <span>10.0</span>
      </div>
    </div>
  );
};

export default MoodSlider;
