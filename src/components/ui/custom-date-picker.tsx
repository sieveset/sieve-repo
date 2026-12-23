import React, { useState, useEffect, useRef } from 'react';

interface CustomDatePickerProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    align?: "left" | "right";
    maxDate?: string | null;
}

const CustomDatePicker = ({ value, onChange, placeholder = "Select date", className = "", align = "left", maxDate = null }: CustomDatePickerProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState(value ? new Date(value) : null);
    const [currentMonth, setCurrentMonth] = useState(selectedDate || new Date());
    const [displayValue, setDisplayValue] = useState('');
    const [showYearPicker, setShowYearPicker] = useState(false);
    const pickerRef = useRef<HTMLDivElement>(null);

    // Format date for display
    const formatDate = (date: Date | null) => {
        if (!date) return '';
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    // Update display value when selectedDate changes
    useEffect(() => {
        setDisplayValue(formatDate(selectedDate));
    }, [selectedDate]);

    // Update selectedDate when value prop changes
    useEffect(() => {
        if (value) {
            setSelectedDate(new Date(value));
            setCurrentMonth(new Date(value));
        } else {
            setSelectedDate(null);
        }
    }, [value]);

    // Close picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Get days in month
    const getDaysInMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    // Get first day of month
    const getFirstDayOfMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    };

    // Get previous month
    const getPreviousMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    };

    // Get next month
    const getNextMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    };

    // Handle year selection
    const handleYearSelect = (year: number) => {
        setCurrentMonth(new Date(year, currentMonth.getMonth(), 1));
        setShowYearPicker(false);
    };

    // Generate years for year picker
    const generateYears = () => {
        const currentYear = new Date().getFullYear();
        const startYear = 1920; // You can adjust this
        const endYear = currentYear;
        const years = [];
        
        for (let year = endYear; year >= startYear; year--) {
            years.push(year);
        }
        return years;
    };

    // Handle date selection
    const handleDateSelect = (day: number) => {
        const newDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
        setSelectedDate(newDate);
        
        // Format date as YYYY-MM-DD without timezone conversion
        const year = newDate.getFullYear();
        const month = String(newDate.getMonth() + 1).padStart(2, '0');
        const dayStr = String(day).padStart(2, '0');
        const formattedDate = `${year}-${month}-${dayStr}`;
        
        onChange(formattedDate);
        setIsOpen(false); // Close modal when date is selected
    };

    // Check if date is selected
    const isSelected = (day: number) => {
        if (!selectedDate) return false;
        return selectedDate.getDate() === day &&
               selectedDate.getMonth() === currentMonth.getMonth() &&
               selectedDate.getFullYear() === currentMonth.getFullYear();
    };

    // Check if date is today
    const isToday = (day: number) => {
        const today = new Date();
        return today.getDate() === day &&
               today.getMonth() === currentMonth.getMonth() &&
               today.getFullYear() === currentMonth.getFullYear();
    };

    // Generate calendar days
    const generateCalendarDays = () => {
        const daysInMonth = getDaysInMonth(currentMonth);
        const firstDay = getFirstDayOfMonth(currentMonth);
        const days = [];

        // Add empty cells for days before the first day of the month
        for (let i = 0; i < firstDay; i++) {
            days.push(null);
        }

        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            days.push(day);
        }

        return days;
    };

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    return (
        <div className={`relative ${className}`} ref={pickerRef}>
            {/* Input Field */}
            <div
                className="flex items-center justify-between w-full px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:border-gray-400 focus-within:ring-1 focus-within:ring-amber-500 focus-within:border-amber-500"
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={`text-sm ${displayValue ? 'text-gray-900' : 'text-gray-500'}`}>
                    {displayValue || placeholder}
                </span>
                <svg 
                    className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </div>

            {/* Calendar Modal */}
            {isOpen && (
                <div 
                    className={`absolute top-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg p-4 min-w-[280px] ${
                        align === "right" ? "right-0" : "left-0"
                    }`}
                    style={{
                        zIndex: 99999,
                        maxHeight: '400px',
                        overflow: 'visible',
                        position: 'absolute'
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (showYearPicker) {
                                    setShowYearPicker(false);
                                } else {
                                    getPreviousMonth();
                                }
                            }}
                            className="p-1 hover:bg-gray-100 rounded"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setShowYearPicker(!showYearPicker);
                            }}
                            className="px-2 py-1 hover:bg-gray-100 rounded text-sm font-medium text-gray-900"
                        >
                            {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                        </button>
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (showYearPicker) {
                                    setShowYearPicker(false);
                                } else {
                                    getNextMonth();
                                }
                            }}
                            className="p-1 hover:bg-gray-100 rounded"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>

                    {/* Year Picker */}
                    {showYearPicker && (
                        <div className="mb-4 max-h-48 overflow-y-auto overflow-x-visible">
                            <div className="grid grid-cols-4 gap-1">
                                {generateYears().map((year) => (
                                    <button
                                        key={year}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleYearSelect(year);
                                        }}
                                        className={`px-2 py-1 text-sm rounded hover:bg-gray-100 ${
                                            year === currentMonth.getFullYear()
                                                ? 'bg-[#947A38] text-white hover:bg-[#806724]'
                                                : 'text-gray-700'
                                        }`}
                                    >
                                        {year}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Day Headers */}
                    {!showYearPicker && (
                        <div className="grid grid-cols-7 gap-1 mb-2">
                            {dayNames.map((day) => (
                                <div key={day} className="text-xs text-gray-500 text-center py-1">
                                    {day}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Calendar Grid */}
                    {!showYearPicker && (
                        <div className="grid grid-cols-7 gap-1">
                            {generateCalendarDays().map((day, index) => {
                            const currentDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day || 1);
                            const isFutureDate = maxDate && currentDate > new Date(maxDate);
                            
                            return (
                                <div key={index} className="w-8 h-8 flex items-center justify-center">
                                    {day ? (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!isFutureDate) {
                                                handleDateSelect(day);
                                            }
                                        }}
                                        disabled={!!isFutureDate}
                                        className={`w-8 h-8 text-sm rounded-full transition-colors ${
                                            isFutureDate
                                                ? 'text-gray-300 cursor-not-allowed'
                                                : isSelected(day)
                                                ? 'bg-[#947A38] text-white hover:bg-[#806724]'
                                                : isToday(day)
                                                ? 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                                                : 'text-gray-700 hover:bg-gray-100'
                                        }`}
                                    >
                                        {day}
                                    </button>
                                    ) : null}
                                </div>
                            );
                        })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CustomDatePicker;
