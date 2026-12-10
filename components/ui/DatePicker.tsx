"use client";

import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { HiOutlineChevronDown, HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi";

interface DatePickerProps {
  selectedDate: Date | null | undefined;
  onSelect: (date: Date) => void;
  className?: string;
  dropdownMode?: "overlay" | "inline";
  minDate?: Date;
}

const POPOVER_W = 312; // w-78
const GAP = 8;
const EDGE = 8;

export default function DatePicker({ selectedDate, onSelect, className, dropdownMode = "overlay", minDate }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const dropdownRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const overlay = dropdownMode !== "inline";

  // Position the calendar against the viewport: flip above when there's no room below,
  // clamp horizontally, and cap the height so it's never cut off.
  const reposition = useCallback(() => {
    const trigger = dropdownRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(POPOVER_W, vw - EDGE * 2);
    const left = Math.max(EDGE, Math.min(rect.left, vw - width - EDGE));
    const height = popoverRef.current?.offsetHeight ?? 400;
    const below = vh - rect.bottom - GAP - EDGE;
    const above = rect.top - GAP - EDGE;
    const placeBelow = below >= height || below >= above;
    const room = Math.max(160, placeBelow ? below : above);
    const used = Math.min(height, room);
    const top = placeBelow ? rect.bottom + GAP : rect.top - GAP - used;
    setPos({ top: Math.max(EDGE, top), left, width, maxHeight: room });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen || !overlay) return;
    reposition();
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [isOpen, overlay, reposition, currentMonth]);

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  const startingEmptyCells = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1; 
  
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));

  const handleDateSelect = (day: number) => {
    if (typeof onSelect === "function") {
      onSelect(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
      setIsOpen(false);
    }
  };

  const formatDate = (date: Date | null | undefined) => {
    if (!date) return "mm/dd/yyyy";
    return `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}/${date.getFullYear()}`;
  };

  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const minimumDate = minDate ? startOfDay(minDate) : undefined;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const t = event.target as Node;
      if (dropdownRef.current?.contains(t) || popoverRef.current?.contains(t)) return;
      setIsOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      {/* Input Button */}
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full h-[52px] flex items-center justify-between outline-none transition-all duration-300 ${className} ${
          isOpen ? "border-primary-green ring-1 ring-primary-green" : ""
        }`}
      >
        <span className={`font-sans font-medium text-[16px] ${selectedDate ? 'text-white' : 'text-white/30'}`}>
          {formatDate(selectedDate)}
        </span>
        <HiOutlineChevronDown className="text-white/50" size={20} />
      </button>

      {/* Dropdown Calendar */}
      {isOpen && (() => {
        const calendar = (
        <div
          ref={popoverRef}
          onMouseDown={(e) => e.stopPropagation()}
          style={overlay ? { position: "fixed", top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width ?? POPOVER_W, maxHeight: pos?.maxHeight, visibility: pos ? "visible" : "hidden" } : undefined}
          className={`${overlay ? "z-[1100] overflow-y-auto" : "relative mt-2 w-78"} bg-popover backdrop-blur-xl border border-white/20 rounded-[20px] p-6.25 shadow-2xl animate-in fade-in zoom-in-95 duration-200 font-sans`}
        >

          <div className="flex items-center justify-between mb-5">
            <span className="font-semibold text-[18px] text-white">
              {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </span>
            
            <div className="flex items-center gap-[12px]">
              <button type="button" onClick={prevMonth} className="w-[26px] h-[26px] rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors text-white">
                <HiOutlineChevronLeft size={14} />
              </button>
              <button type="button" onClick={nextMonth} className="w-[26px] h-[26px] rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors text-white">
                <HiOutlineChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 mb-2 place-items-center">
            {weekDays.map(day => (
              <div key={day} className="h-[37px] w-[37px] flex items-center justify-center">
                <span className="font-semibold text-[11px] text-white/50">{day}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 place-items-center">
            {Array.from({ length: startingEmptyCells }).map((_, i) => (
              <div key={`empty-${i}`} className="h-[37px] w-[37px]" />
            ))}
            
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isSelected = selectedDate?.getDate() === day && 
                               selectedDate?.getMonth() === currentMonth.getMonth() && 
                               selectedDate?.getFullYear() === currentMonth.getFullYear();
              const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
              const isDisabled = Boolean(minimumDate && date < minimumDate);
              
              return (
                <div key={day} className="h-[37px] w-[37px] flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => handleDateSelect(day)}
                    disabled={isDisabled}
                    className={`flex items-center justify-center font-medium text-[14px] transition-all rounded-full w-[32px] h-[32px]
                      ${isSelected 
                        ? 'bg-primary-green text-white shadow-[0_0_10px_rgba(115,191,68,0.5)]' 
                        : isDisabled
                          ? 'cursor-not-allowed text-white/20'
                          : 'text-white hover:bg-white/10'
                      }
                    `}
                  >
                    {day}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        );
        return overlay && typeof document !== "undefined" ? createPortal(calendar, document.body) : calendar;
      })()}
    </div>
  );
}
