"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import CustomDatePicker from "./custom-date-picker"

interface DatePickerProps {
    date: Date | undefined;
    setDate: (date: Date | undefined) => void;
    placeholder?: string;
    disabled?: (date: Date) => boolean;
    fromYear?: number;
    toYear?: number;
    useCustom?: boolean; // New prop to choose between custom and default
    maxDate?: string; // For custom date picker
    align?: "left" | "right"; // For custom date picker
}

export function DatePicker({ 
    date, 
    setDate, 
    placeholder="Pick a date", 
    disabled, 
    fromYear, 
    toYear, 
    useCustom = false,
    maxDate,
    align = "left"
}: DatePickerProps) {

  const isValidDate = date instanceof Date && !isNaN(date.getTime());

  // Use custom date picker if useCustom is true
  if (useCustom) {
    return (
      <CustomDatePicker
        value={isValidDate ? format(date, "yyyy-MM-dd") : ""}
        onChange={(value) => {
          if (value) {
            // When a date string like '2024-05-10' is passed to new Date(),
            // it's interpreted as UTC midnight. In timezones behind UTC,
            // this can result in the previous day. To avoid this, we can
            // split the string and construct the date with local time parts.
            const parts = value.split('-').map(Number);
            const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
            setDate(localDate);
          } else {
            setDate(undefined);
          }
        }}
        placeholder={placeholder}
        maxDate={maxDate}
        align={align}
      />
    );
  }

  // Default date picker implementation
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={"outline"}
          className={cn(
            "w-full justify-start text-left font-normal",
            !isValidDate && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {isValidDate ? format(date, "PPP") : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          disabled={disabled}
          initialFocus
          captionLayout={fromYear && toYear ? "dropdown-buttons" : undefined}
          fromYear={fromYear}
          toYear={toYear}
          footer={
             <div className="flex justify-between items-center px-4 py-2 border-t">
                <Button variant="ghost" onClick={() => setDate(undefined)}>Clear</Button>
                <Button variant="ghost" onClick={() => setDate(new Date())}>Today</Button>
            </div>
          }
        />
      </PopoverContent>
    </Popover>
  )
}
