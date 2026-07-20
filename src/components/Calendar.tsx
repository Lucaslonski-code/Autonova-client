/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  selectedDate: string; // YYYY-MM-DD
  onDateSelect: (date: string) => void;
  highlightedDates?: string[]; // Dates with appointments
}

export const Calendar: React.FC<CalendarProps> = ({ 
  selectedDate, 
  onDateSelect, 
  highlightedDates = [] 
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate || new Date()));

  const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  
  // Month names in Portuguese
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month, 1).getDay();
  };

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const daysInMonth = getDaysInMonth(currentMonth);
  const firstDay = getFirstDayOfMonth(currentMonth);

  const days = [];
  // Fill initial offset
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  // Fill calendar days
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i));
  }

  const formatIsoDate = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  return (
    <div className="w-full bg-brand-surface border border-brand-border rounded-[20px] p-5 select-none shadow-premium">
      {/* Month Header */}
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-semibold text-brand-primary font-display tracking-wide uppercase">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h4>
        <div className="flex gap-1">
          <button 
            onClick={handlePrevMonth}
            className="p-1 rounded hover:bg-brand-border text-brand-text-muted hover:text-brand-primary transition-all"
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            onClick={handleNextMonth}
            className="p-1 rounded hover:bg-brand-border text-brand-text-muted hover:text-brand-primary transition-all"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Week days header */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-brand-text-muted/60 uppercase mb-2 font-mono">
        {daysOfWeek.map((d, i) => (
          <div key={i} className="py-1">{d}</div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {days.map((day, idx) => {
          if (!day) return <div key={idx} className="py-1.5" />;
          
          const formattedDate = formatIsoDate(day);
          const isSelected = formattedDate === selectedDate;
          const isToday = formatIsoDate(new Date()) === formattedDate;
          const hasAppointments = highlightedDates.includes(formattedDate);

          return (
            <button
              key={idx}
              onClick={() => onDateSelect(formattedDate)}
              className={`
                relative py-2 text-xs font-medium rounded-md transition-all duration-100 flex flex-col items-center justify-center gap-0.5
                ${isSelected 
                  ? 'bg-brand-primary text-brand-bg font-bold shadow-md' 
                  : isToday 
                    ? 'border border-brand-accent/50 text-brand-accent hover:bg-brand-border/40' 
                    : 'text-brand-primary hover:bg-brand-border/40'}
              `}
            >
              <span>{day.getDate()}</span>
              {hasAppointments && !isSelected && (
                <span className={`w-1 h-1 rounded-full ${isToday ? 'bg-brand-accent' : 'bg-brand-text-muted'} absolute bottom-1`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
