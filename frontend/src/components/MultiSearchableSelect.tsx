import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface MultiSearchableSelectProps {
  value: string[];
  onChange: (value: string[]) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export default function MultiSearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select options...",
  disabled = false,
  className = ""
}: MultiSearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = inputValue
    ? options.filter(opt => opt.label.toLowerCase().includes(inputValue.toLowerCase()))
    : options;

  const handleToggle = (optValue: string) => {
    if (value.includes(optValue)) {
      onChange(value.filter(v => v !== optValue));
    } else {
      onChange([...value, optValue]);
    }
  };

  const removeValue = (optValue: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter(v => v !== optValue));
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <div 
        className={`w-full flex flex-wrap gap-2 items-center min-h-[44px] px-3 py-1.5 pr-10 rounded-xl border bg-surface-container-lowest transition-all duration-200 cursor-text ${
          isOpen ? 'border-primary shadow-none ring-2 ring-primary/50' : 'border-outline-variant/50'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-outline'}`}
        onClick={() => !disabled && setIsOpen(true)}
      >
        {value.map(val => {
          const opt = options.find(o => o.value === val);
          if (!opt) return null;
          return (
            <span key={val} className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-lg text-xs font-medium">
              {opt.label}
              <button 
                type="button"
                onClick={(e) => removeValue(val, e)}
                className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          );
        })}
        <input
          type="text"
          disabled={disabled}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
          }}
          placeholder={value.length === 0 ? placeholder : ""}
          className="flex-1 min-w-[50px] bg-transparent border-none focus:outline-none focus:ring-0 text-sm text-on-surface p-1"
        />
        <ChevronDown 
          className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none transition-transform duration-300 ${isOpen ? 'rotate-180 text-primary' : ''}`} 
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-xl shadow-surface-variant/20 overflow-hidden ring-1 ring-black/5 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-64 overflow-y-auto p-1.5 custom-scrollbar">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-6 text-sm text-center text-on-surface-variant">
                No matching results found.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = value.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      handleToggle(opt.value);
                      setInputValue('');
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 text-sm text-left rounded-xl transition-all duration-200 ${
                      isSelected 
                        ? 'bg-primary/5 text-primary font-bold' 
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'bg-primary border-primary text-on-primary' : 'border-outline-variant'
                    }`}>
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                    {opt.label}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
