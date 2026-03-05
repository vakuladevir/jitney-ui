import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { BaseApiService } from './base-api.service';
import { TripPlannerVO } from '../model/tripPlannerVO.model';

@Injectable({
  providedIn: 'root'
})
export class TripPlannerService extends BaseApiService {
  
  /**
   * Get all trip planners from the backend API
   */
  getAllTripPlanners(): Observable<TripPlannerVO[]> {
    return this.get<TripPlannerVO[]>('/trip-planner/getAll').pipe(
      catchError((error: any) => {
        console.warn('⚠️ TripPlanner API failed, using fallback data:', error);
        return of(this.getFallbackTripPlanners());
      })
    );
  }

  /**
   * Search trips based on search criteria
   * Calls the /trip-planner/getAll API and filters locally based on criteria
   */
  searchTrips(searchData: {
    tripType: string;
    fromLoc: string;
    toLoc: string;
    departureDate: string;
    returnDate?: string;
  }): Observable<TripPlannerVO[]> {
    console.log('🔍 TripPlannerService.searchTrips called with:', searchData);
    
    return this.getAllTripPlanners().pipe(
      map(trips => {
        console.log('📊 Total trips available:', trips.length);
        console.log('🚌 Available trips:', trips);
        
        const filteredTrips = trips.filter(trip => {
          console.log(`🔍 Checking trip ${trip.tripPlannerId}:`);
          
          // Skip trip type comparison - show all trip types for the route
          console.log(`  - Trip Type: "${trip.tripType}" (not filtered)`);
          
          // Match locations
          const fromLocMatch = trip.fromLoc === searchData.fromLoc;
          const toLocMatch = trip.toLoc === searchData.toLoc;
          const locationMatch = fromLocMatch && toLocMatch;
          console.log(`  - From Location: "${trip.fromLoc}" vs "${searchData.fromLoc}" = ${fromLocMatch}`);
          console.log(`  - To Location: "${trip.toLoc}" vs "${searchData.toLoc}" = ${toLocMatch}`);
          
          // Match departure date (compare date parts only)
          let dateMatch = false;
          if (trip.srcStartDate) {
            // Extract just the date part (YYYY-MM-DD) for comparison
            const tripDate = trip.srcStartDate.substring(0, 10); // "2025-11-17"
            
            // Extract date from search criteria - handle both ISO and date string formats
            let searchDate = '';
            if (searchData.departureDate.includes('T')) {
              // ISO format: "2025-11-16T06:30:00.000Z"
              searchDate = searchData.departureDate.substring(0, 10);
            } else {
              // Date string format: "2025-11-17"
              searchDate = searchData.departureDate;
            }
            
            dateMatch = tripDate === searchDate;
            
            console.log(`  - Date comparison: Trip="${tripDate}" vs Search="${searchDate}" (extracted from "${searchData.departureDate}") = ${dateMatch}`);
          }
          
          // For round trips, also check return date if provided (but only if user selected round trip)
          let returnDateMatch = true;
          if (searchData.tripType.toLowerCase() === 'roundtrip' && searchData.returnDate && trip.rtSrcStartDate) {
            const tripReturnDate = trip.rtSrcStartDate.substring(0, 10);
            const searchReturnDate = searchData.returnDate.substring(0, 10);
            returnDateMatch = tripReturnDate === searchReturnDate;
            
            console.log(`  - Return Date comparison: Trip="${tripReturnDate}" vs Search="${searchReturnDate}" = ${returnDateMatch}`);
          }
          
          const finalMatch = locationMatch && dateMatch && returnDateMatch;
          console.log(`  - Final Match Result: ${finalMatch}`);
          console.log(`  - Match breakdown: location=${locationMatch}, date=${dateMatch}, return=${returnDateMatch}`);
          
          return finalMatch;
        });
        
        console.log('✅ Filtered trips:', filteredTrips);
        
        // TEMPORARY DEBUG: If no filtered results, let's also check why
        if (filteredTrips.length === 0) {
          console.log('❌ No trips matched the criteria. Let\'s analyze:');
          console.log('Search criteria:', searchData);
          console.log('Available trips:', trips.map(t => ({
            id: t.tripPlannerId,
            type: t.tripType,
            from: t.fromLoc,
            to: t.toLoc,
            date: t.srcStartDate
          })));
        }
        
        return filteredTrips;
      })
    );
  }

  /**
   * Get trips between specific locations
   */
  getTripsBetweenLocations(fromLoc: string, toLoc: string): Observable<TripPlannerVO[]> {
    return this.getAllTripPlanners().pipe(
      map(trips => 
        trips.filter(trip => 
          trip.fromLoc === fromLoc && trip.toLoc === toLoc
        )
      )
    );
  }

  /**
   * Get trips by departure date
   */
  getTripsByDate(departureDate: string): Observable<TripPlannerVO[]> {
    return this.getAllTripPlanners().pipe(
      map(trips => 
        trips.filter(trip => {
          // Use srcStartDate field from TripPlannerVO model
          return trip.srcStartDate === departureDate;
        })
      )
    );
  }

  /**
   * Get available trips from a specific location
   */
  getTripsFromLocation(fromLoc: string): Observable<TripPlannerVO[]> {
    return this.getAllTripPlanners().pipe(
      map(trips => trips.filter(trip => trip.fromLoc === fromLoc))
    );
  }

  /**
   * Get available trips to a specific location
   */
  getTripsToLocation(toLoc: string): Observable<TripPlannerVO[]> {
    return this.getAllTripPlanners().pipe(
      map(trips => trips.filter(trip => trip.toLoc === toLoc))
    );
  }

  /**
   * Get trip by ID
   */
  getTripById(tripId: number): Observable<TripPlannerVO | undefined> {
    return this.getAllTripPlanners().pipe(
      map(trips => trips.find(trip => trip.tripPlannerId === tripId))
    );
  }

  /**
   * Get popular destinations (most frequent toLoc)
   */
  getPopularDestinations(limit: number = 5): Observable<string[]> {
    return this.getAllTripPlanners().pipe(
      map(trips => {
        const destinationCount = new Map<string, number>();
        
        trips.forEach(trip => {
          const count = destinationCount.get(trip.toLoc) || 0;
          destinationCount.set(trip.toLoc, count + 1);
        });

        return Array.from(destinationCount.entries())
          .sort(([,a], [,b]) => b - a)
          .slice(0, limit)
          .map(([destination]) => destination);
      })
    );
  }

  /**
   * Get popular origins (most frequent fromLoc)
   */
  getPopularOrigins(limit: number = 5): Observable<string[]> {
    return this.getAllTripPlanners().pipe(
      map(trips => {
        const originCount = new Map<string, number>();
        
        trips.forEach(trip => {
          const count = originCount.get(trip.fromLoc) || 0;
          originCount.set(trip.fromLoc, count + 1);
        });

        return Array.from(originCount.entries())
          .sort(([,a], [,b]) => b - a)
          .slice(0, limit)
          .map(([origin]) => origin);
      })
    );
  }

  /**
   * Search trips by any text (locations, etc.)
   */
  searchTripsText(searchTerm: string): Observable<TripPlannerVO[]> {
    return this.getAllTripPlanners().pipe(
      map(trips => {
        const lowerSearchTerm = searchTerm.toLowerCase();
        return trips.filter(trip => 
          trip.fromLoc?.toLowerCase().includes(lowerSearchTerm) ||
          trip.toLoc?.toLowerCase().includes(lowerSearchTerm)
        );
      })
    );
  }

  /**
   * Calculate estimated trip duration (utility method)
   */
  calculateTripDuration(trip: TripPlannerVO): string {
    // Calculate duration based on start and end dates
    if (trip.srcStartDate && trip.desEndDate) {
      try {
        const startDate = new Date(trip.srcStartDate);
        const endDate = new Date(trip.desEndDate);
        const diffMs = endDate.getTime() - startDate.getTime();
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${minutes}m`;
      } catch (error) {
        console.warn('Error calculating trip duration:', error);
      }
    }
    
    // Default estimation
    return '4h 30m';
  }

  /**
   * Calculate estimated trip price (utility method)
   */
  calculateTripPrice(trip: TripPlannerVO, distance?: number): number {
    // Use costPerSeat if available
    if (trip.costPerSeat) {
      return trip.costPerSeat;
    }
    
    // Use tripCost divided by number of seats if available
    if (trip.tripCost && trip.noOfSeats) {
      return Math.round(trip.tripCost / trip.noOfSeats);
    }
    
    // Default estimation based on distance
    const basePrice = 15;
    const pricePerKm = 0.8;
    const estimatedDistance = distance || 200; // Default distance
    return Math.round(basePrice + (estimatedDistance * pricePerKm));
  }

  /**
   * Get fallback trip planner data when backend is unavailable
   */
  getFallbackTripPlanners(): TripPlannerVO[] {
    return [
      {
        tripPlannerId: 4,
        tripGroupId: "TG_15092025_16092025_ded9a9d72a3d4eceb8ce3ccfd591836f",
        tripId: null,
        tripType: "oneway",
        isLtp: true,
        routeCode1: "CN-PDY",
        routeCode2: "",
        fromLoc: "Chennai-CN",
        toLoc: "Pondicherry-PDY",
        srcStartDate: "2025-09-16T12:41:00",
        desEndDate: "2025-09-16T18:41:00",
        rtFromLoc: "",
        rtToLoc: "",
        rtSrcStartDate: null,
        rtDesEndDate: null,
        vehicleId: 2,
        vehicleCode: "UR-TN-2020-1",
        fleetId: 2,
        driverId: 2,
        driverPhoneNo: "7898789876",
        returnDriverId: 0,
        returnDriverPhoneNo: '',
        tripCost: 7840.63,
        noOfSeats: 16,
        costPerSeat: 490.04,
        itemName: "Cookies",
        itemIds: "8",
        tripStatus: "Planned",
        createdBy: "Vakula",
        creationDate: new Date("2025-09-14T08:57:37.054")
      },
      {
        tripPlannerId: 43,
        tripGroupId: "TG_17112025_17112025_9a1dfcd",
        tripId: null,
        tripType: "oneway",
        isLtp: false,
        routeCode1: "CN-PDY",
        routeCode2: "",
        fromLoc: "Chennai-CN",
        toLoc: "Pondicherry-PDY",
        srcStartDate: "2025-11-17T07:02:00",
        desEndDate: "2025-11-17T19:02:00",
        rtFromLoc: "",
        rtToLoc: "",
        rtSrcStartDate: null,
        rtDesEndDate: null,
        vehicleId: 3,
        vehicleCode: "UR-TN-2025-2",
        fleetId: 4,
        driverId: 2,
        driverPhoneNo: "7898789876",
        returnDriverId: 0,
        returnDriverPhoneNo: '',
        tripCost: 7840.63,
        noOfSeats: 16,
        costPerSeat: 490.04,
        itemName: "Cookies, Coffee",
        itemIds: "8,9",
        tripStatus: "Planned",
        createdBy: "Vakula",
        creationDate: new Date("2025-11-16T08:34:19.911")
      },
      {
        tripPlannerId: 44,
        tripGroupId: "TG_16112025_16112025_test",
        tripId: null,
        tripType: "oneway",
        isLtp: false,
        routeCode1: "CN-PDY",
        routeCode2: "",
        fromLoc: "Chennai-CN",
        toLoc: "Pondicherry-PDY",
        srcStartDate: "2025-11-16T09:00:00",
        desEndDate: "2025-11-16T21:00:00",
        rtFromLoc: "",
        rtToLoc: "",
        rtSrcStartDate: null,
        rtDesEndDate: null,
        vehicleId: 1,
        vehicleCode: "UR-TN-2020-1",
        fleetId: 2,
        driverId: 1,
        driverPhoneNo: "9876543210",
        returnDriverId: 0,
        returnDriverPhoneNo: '',
        tripCost: 6000.00,
        noOfSeats: 20,
        costPerSeat: 300.00,
        itemName: "Tea, Biscuits",
        itemIds: "1,2",
        tripStatus: "Planned",
        createdBy: "Admin",
        creationDate: new Date("2025-11-16T06:00:00.000")
      },
      {
        tripPlannerId: 7,
        tripGroupId: "TG_15092025_15092025_dd9b674",
        tripId: null,
        tripType: "roundtrip",
        isLtp: false,
        routeCode1: "PDY-CN",
        routeCode2: "CN-PDY",
        fromLoc: "Pondicherry-PDY",
        toLoc: "Chennai-CN",
        srcStartDate: "2025-09-15T14:26:00",
        desEndDate: "2025-09-15T20:26:00",
        rtFromLoc: "Chennai-CN",
        rtToLoc: "Pondicherry-PDY",
        rtSrcStartDate: "2025-09-16T15:26:00",
        rtDesEndDate: "2025-09-16T20:26:00",
        vehicleId: 2,
        vehicleCode: "UR-TN-2020-1",
        fleetId: 2,
        driverId: 2,
        driverPhoneNo: "7898789876",
        returnDriverId: 0,
        returnDriverPhoneNo: '',
        tripCost: 11618.75,
        noOfSeats: 16,
        costPerSeat: 726.17,
        itemName: "",
        itemIds: "",
        tripStatus: "Planned",
        createdBy: "Vakula",
        creationDate: new Date("2025-09-14T08:57:37.054")
      }
    ];
  }
}