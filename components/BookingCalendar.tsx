"use client";

import React, { useMemo } from "react";
import { useMarketplace } from "@/components/MarketplaceProvider";
import { GlassCard } from "@/components/ui/GlassCard";

interface BookingCalendarProps {
  listingId: string;
  className?: string;
}

export function BookingCalendar({ listingId, className }: BookingCalendarProps) {
  const { bookings } = useMarketplace();

  // Get all bookings for this listing
  const listingBookings = useMemo(() => {
    return bookings.filter(
      (b) => b.listingId === listingId && b.status !== "cancelled"
    );
  }, [bookings, listingId]);

  // Get booked dates
  const bookedDates = useMemo(() => {
    const dates = new Set<string>();
    listingBookings.forEach((booking) => {
      const start = new Date(booking.startIso);
      const end = new Date(booking.endIso);
      
      // Add all dates between start and end
      let current = new Date(start);
      while (current <= end) {
        dates.add(current.toISOString().split("T")[0]);
        current.setDate(current.getDate() + 1);
      }
    });
    return dates;
  }, [listingBookings]);

  // Generate calendar grid for next 2 months
  const calendarData = useMemo(() => {
    const today = new Date();
    const months = [];
    
    for (let monthOffset = 0; monthOffset < 2; monthOffset++) {
      const month = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
      const monthName = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      const firstDayOfWeek = month.getDay();
      
      const days = [];
      
      // Empty cells for alignment
      for (let i = 0; i < firstDayOfWeek; i++) {
        days.push(null);
      }
      
      // Days of the month
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(month.getFullYear(), month.getMonth(), day);
        const dateStr = date.toISOString().split("T")[0];
        const isPast = date < today && dateStr !== today.toISOString().split("T")[0];
        const isBooked = bookedDates.has(dateStr);
        const isPending = listingBookings.some(
          (b) =>
            b.status === "awaiting_payment" &&
            dateStr >= b.startIso.split("T")[0] &&
            dateStr <= b.endIso.split("T")[0]
        );
        
        days.push({
          day,
          dateStr,
          isPast,
          isBooked,
          isPending,
          isAvailable: !isPast && !isBooked && !isPending,
        });
      }
      
      months.push({ monthName, days });
    }
    
    return months;
  }, [bookedDates, listingBookings]);

  return (
    <GlassCard variant="widget" className={`p-5 space-y-4 ${className || ""}`}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold text-[#111318]">
          Booking Availability
        </h3>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            Available
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-rose-500"></span>
            Booked
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            Pending
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {calendarData.map((monthData, monthIdx) => (
          <div key={monthIdx} className="space-y-3">
            <h4 className="text-sm font-semibold text-[#111318] text-center">
              {monthData.monthName}
            </h4>
            
            {/* Week day headers */}
            <div className="grid grid-cols-7 gap-1 text-xs font-medium text-stone-600 text-center">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {monthData.days.map((dayData, dayIdx) => (
                <div
                  key={dayIdx}
                  className={`aspect-square flex items-center justify-center text-xs rounded-lg ${
                    !dayData
                      ? ""
                      : dayData.isPast
                      ? "bg-stone-100 text-stone-400"
                      : dayData.isBooked
                      ? "bg-rose-500 text-white font-semibold cursor-not-allowed"
                      : dayData.isPending
                      ? "bg-amber-500 text-white font-semibold"
                      : "bg-emerald-500 text-white font-semibold hover:bg-emerald-600 cursor-pointer"
                  }`}
                  title={
                    dayData
                      ? dayData.isBooked
                        ? "Booked"
                        : dayData.isPending
                        ? "Pending Payment"
                        : dayData.isAvailable
                        ? "Available"
                        : "Past Date"
                      : ""
                  }
                >
                  {dayData?.day}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {listingBookings.length > 0 && (
        <div className="pt-3 border-t border-stone-200 text-xs text-stone-600">
          <strong>{listingBookings.length}</strong> active booking(s) for this listing
        </div>
      )}
    </GlassCard>
  );
}
