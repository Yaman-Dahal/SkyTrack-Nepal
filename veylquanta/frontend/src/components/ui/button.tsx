import React from 'react';

export const Button: React.FC<{
  type?: "button" | "submit" | "reset";
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}> = ({ type = "button", children, className, disabled }) => {
  return (
    <button
      className={`bg-violet-600 hover:bg-violet-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${className || ""}`}
      type={type}
      disabled={disabled}
    >
      {children}
    </button>
  );
};
