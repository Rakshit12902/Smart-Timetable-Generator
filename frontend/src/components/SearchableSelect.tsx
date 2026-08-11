import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export default function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  disabled = false,
  className = ""
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync input value with selected option when dropdown closes or value changes externally
  useEffect(() => {
    if (!isOpen) {
      setInputValue(selectedOption ? selectedOption.label : '');
    }
  }, [isOpen, value, options, selectedOption]);

  // If the user hasn't typed anything new (input matches current selection), show all options.
  // Otherwise, filter options based on their search query.
  const isTypingNewQuery = isOpen && inputValue !== (selectedOption ? selectedOption.label : '');
  const filteredOptions = isTypingNewQuery
    ? options.filter(opt => opt.label.toLowerCase().includes(inputValue.toLowerCase()))
    : options;

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <div className="relative">
        <input
          type="text"
          disabled={disabled}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
          }}
          onFocus={(e) => {
            setIsOpen(true);
            e.target.select();
          }}
          placeholder={placeholder}
          className={`w-full text-left px-4 py-2.5 pr-10 rounded-xl border bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 text-on-surface font-medium ${
            isOpen ? 'border-primary shadow-none' : 'border-outline-variant/50'
          } ${
            disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-outline'
          }`}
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
              filteredOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 my-0.5 text-sm text-left rounded-xl transition-all duration-200 ${
                    opt.value === value 
                      ? 'bg-primary-container text-on-primary-container font-semibold' 
                      : 'text-on-surface hover:bg-surface-container font-medium hover:pl-4'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {opt.value === value && <Check className="w-4 h-4 shrink-0 ml-2 text-primary" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
