import React from 'react';
import { resolveFoodImage } from '../utils/foodImages';

interface FoodIconProps {
  name?: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'full' | 'xl' | '2xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

const ROUNDED_MAP = {
  full: 'rounded-full',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
};

export const FoodIcon: React.FC<FoodIconProps> = ({
  name,
  imageUrl,
  size = 'md',
  rounded = 'xl',
  className = '',
}) => {
  const sz = SIZE_MAP[size];
  const radius = ROUNDED_MAP[rounded];
  const resolved = resolveFoodImage(name, imageUrl);
  const [src, setSrc] = React.useState(resolved);

  React.useEffect(() => {
    setSrc(resolveFoodImage(name, imageUrl));
  }, [name, imageUrl]);

  return (
    <div
      className={`${sz} ${radius} overflow-hidden shrink-0 ring-1 ring-kf-creamDeep bg-kf-cream shadow-sm ${className}`}
    >
      <img
        src={src}
        alt={name || 'Món ăn'}
        className="w-full h-full object-cover"
        loading="lazy"
        onError={() => {
          const fallback = resolveFoodImage(name, null);
          if (src !== fallback) setSrc(fallback);
        }}
      />
    </div>
  );
};
