import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { fetchBookings, searchBookings } from "@/api/bookings";
import { BookingsHeader } from "@/components/bookings/BookingsHeader";
import { BookingsFilter } from "@/components/bookings/BookingsFilter";
import { BookingCard } from "@/components/bookings/BookingCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

import { BookingDetailsDialog } from "@/components/BookingDetailsDialog";
import { CreateOfflineBookingDialog } from "@/components/bookings/CreateOfflineBookingDialog";
import { BookingData } from "@/api/bookings";

const PAGE_SIZE = 20;

const Bookings = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("latest");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [selectedBooking, setSelectedBooking] = useState<BookingData | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newBookingOpen, setNewBookingOpen] = useState(false);

  const trimmedSearch = searchQuery.trim();

  const { data: bookings, isLoading, error } = useQuery({
    queryKey: ["bookings", trimmedSearch, statusFilter, paymentStatusFilter, sortBy, startDate, endDate, page],
    queryFn: () => {
      const commonParams = {
        sortBy,
        bookingStatus: statusFilter,
        paymentStatus: paymentStatusFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        size: PAGE_SIZE,
      };
      return trimmedSearch
        ? searchBookings({ ...commonParams, query: trimmedSearch })
        : fetchBookings(commonParams);
    },
  });

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setPage(1);
  };
  const handleStatusChange = (s: string) => {
    setStatusFilter(s);
    setPage(1);
  };
  const handlePaymentStatusChange = (s: string) => {
    setPaymentStatusFilter(s);
    setPage(1);
  };
  const handleSortChange = (s: string) => {
    setSortBy(s);
    setPage(1);
  };
  const handleStartDateChange = (d: string) => {
    setStartDate(d);
    setPage(1);
  };
  const handleEndDateChange = (d: string) => {
    setEndDate(d);
    setPage(1);
  };

  const handleViewDetails = (booking: BookingData) => {
    setSelectedBooking(booking);
    setDialogOpen(true);
  };

  const filteredAndSorted = useMemo(() => {
    if (!bookings) return [];
    // Server handles search, filtering, sorting, and pagination; keep client-side amount sort if selected
    if (sortBy === "amount-desc") {
      return [...bookings].sort((a, b) => b["gross amount"] - a["gross amount"]);
    }
    if (sortBy === "amount-asc") {
      return [...bookings].sort((a, b) => a["gross amount"] - b["gross amount"]);
    }
    return bookings;
  }, [bookings, sortBy]);

  if (isLoading) {
    return (
      <div className="space-y-8 animate-fade-in">
        <div className="flex justify-between items-center">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-12 w-32" />
        </div>
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="space-y-5">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8 animate-fade-in">
        <BookingsHeader onNewBooking={() => setNewBookingOpen(true)} />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Failed to load bookings. {error instanceof Error ? error.message : "Unknown error occured."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in pb-24">
      <BookingsHeader onNewBooking={() => setNewBookingOpen(true)} />

      <BookingsFilter
        searchQuery={searchQuery}
        setSearchQuery={handleSearchChange}
        statusFilter={statusFilter}
        setStatusFilter={handleStatusChange}
        paymentStatusFilter={paymentStatusFilter}
        setPaymentStatusFilter={handlePaymentStatusChange}
        sortBy={sortBy}
        setSortBy={handleSortChange}
        startDate={startDate}
        setStartDate={handleStartDateChange}
        endDate={endDate}
        setEndDate={handleEndDateChange}
      />

      <div className="grid gap-4 sm:gap-6">
        {filteredAndSorted.length === 0 && (
          <Card className="p-8 sm:p-12 text-center border-dashed border-border/60 bg-accent/5">
            <p className="text-lg font-bold text-foreground">No bookings found</p>
            <p className="text-sm text-muted-foreground mt-2">Try adjusting your search or filters.</p>
          </Card>
        )}

        {filteredAndSorted.map((booking, index) => (
          <BookingCard
            key={booking.booking_ID}
            booking={booking}
            index={index}
            onViewDetails={handleViewDetails}
          />
        ))}
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">Page {page}</span>
        <Button
          variant="outline"
          disabled={filteredAndSorted.length < PAGE_SIZE}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>

      <BookingDetailsDialog
        booking={selectedBooking}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />

      <CreateOfflineBookingDialog
        open={newBookingOpen}
        onOpenChange={setNewBookingOpen}
      />
    </div>
  );
};

export default Bookings;
