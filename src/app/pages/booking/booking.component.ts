import { Component, OnInit } from '@angular/core';
import { BookingService } from '../../services/booking.service';
import { VehicleService } from '../../services/vehicle.service';
import { VTypeMasterService } from '../../services/vTypeMaster.service';
import { TripPlannerVO } from 'src/app/model/tripPlannerVO.model';
import { VTypeMasterVO } from 'src/app/model/vTypeMasterVO.model';

@Component({
  selector: 'app-booking',
  templateUrl: './booking.component.html',
  styleUrls: ['./booking.component.scss']
})
export class BookingComponent implements OnInit {
  selectedTrip: TripPlannerVO | null = null;
  passengers = 1;

  seatingImageUrl?: string;
  seatingInfo?: string;
  bookedSeats: string[] = [];
  vehicleTypeName = 'N/A';

  selectedSeats: string[] = [];
  bookingMessage = '';

  constructor(
    private bookingService: BookingService,
    private vehicleService: VehicleService,
    private vTypeMasterService: VTypeMasterService
  ) { }

  ngOnInit(): void {
    const trip = this.bookingService.getCurrentSelectedTrip();
    if (!trip) {
      // No selected trip - stay on page and show message
      this.selectedTrip = null;
      return;
    }

    this.selectedTrip = trip;
    this.passengers = Math.max(1, Number((trip as any).passengers || 1));

    // Load vehicle -> vtype master to get seating info
    this.vehicleService.getAllVehicleDetails().subscribe({
      next: (vehicles) => {
        const veh = vehicles.find(v => v.vehicleId === trip.vehicleId) as any;
        if (!veh) return;

        // Attempt to find VTypeMaster by id
        const vtypeId = veh?.vTypeId ?? veh?.vtypeId ?? veh?.vtypeID ?? null;
        if (vtypeId != null) {
          this.vTypeMasterService.getAllVTypeMasters().subscribe({
            next: (vTypes) => {
              const vt = vTypes.find(v => v.vtypeId === Number(vtypeId));
              if (vt) {
                this.seatingImageUrl = vt.seatingImageUrl;
                this.seatingInfo = vt.seatingInfo;
                this.vehicleTypeName = vt.vtypeName || 'N/A';
              }
            },
            error: () => {}
          });
        } else if (veh?.vehicleType) {
          // fallback match by name
          this.vTypeMasterService.getAllVTypeMasters().subscribe({
            next: (vTypes) => {
              const vt = vTypes.find(v => v.vtypeName.toLowerCase() === String(veh.vehicleType).toLowerCase());
              if (vt) {
                this.seatingImageUrl = vt.seatingImageUrl;
                this.seatingInfo = vt.seatingInfo;
                this.vehicleTypeName = vt.vtypeName || 'N/A';
              }
            }, error: () => {}
          });
        }
      },
      error: () => {}
    });

    // If trip contains pre-booked seats info, pull them (optional)
    // Expecting trip.bookedSeats?: string[] or trip.bookedSeatNumbers
    if ((trip as any).bookedSeats) {
      this.bookedSeats = (trip as any).bookedSeats || [];
    }

    // Restore selected seats if previously chosen
    this.bookingService.getCurrentSelectedSeats();
    const prev = this.bookingService.getCurrentSelectedSeats();
    if (prev && prev.length) {
      this.selectedSeats = prev;
    }
  }

  onSeatsSelected(seats: string[]) {
    this.selectedSeats = seats;
    this.bookingService.setSelectedSeats(seats);
  }

  confirmBooking() {
    // For now, simulate booking by persisting to BookingService and showing a message
    this.bookingService.setSelectedSeats(this.selectedSeats);
    this.bookingMessage = `Reserved seats: ${this.selectedSeats.join(', ')}. Proceed to payment (not implemented).`;
    console.log('Booking confirmed (simulated) for trip', this.selectedTrip?.tripPlannerId, this.selectedSeats);
  }

}
