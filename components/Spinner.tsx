
import React from 'react';

interface SpinnerProps {
  fullscreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const Spinner: React.FC<SpinnerProps> = ({ fullscreen = false, size = 'md' }) => {
  const sizeClasses = {
    sm: 'h-6 w-6 border-2',
    md: 'h-10 w-10 border-4',
    lg: 'h-16 w-16 border-4',
  };

  const spinnerElement = (
    <div className={`animate-spin rounded-full border-primary border-t-transparent ${sizeClasses[size]}`}></div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 bg-dark bg-opacity-75 flex justify-center items-center z-50">
        {spinnerElement}
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center">
       {spinnerElement}
    </div>
  );
};

export default Spinner;
