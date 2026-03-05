import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { RoutesService } from './routes.service';
import { RouteMapService } from './route-map.service';
import { TripPlannerService } from './trip-planner.service';

// Import Models
import { RoutesVO } from '../model/routesVO.model';
import { RouteMapVO } from '../model/routeMapVO.model';
import { TripPlannerVO } from '../model/tripPlannerVO.model';

export interface SearchCriteria {
  fromLocation: string;
  toLocation: string;
  departureDate: string;
  returnDate?: string;
  passengers: number;
  tripType: 'oneWay' | 'roundTrip';
}

export interface PopularRoute {
  from: string;
  to: string;
  price: number;
  duration: string;
  frequency: number;
}

@Injectable({
  providedIn: 'root'
})
export class BookingService extends BaseApiService {
  
  // Search criteria storage
  private searchCriteria = new BehaviorSubject<SearchCriteria>({
    fromLocation: '',
    toLocation: '',
    departureDate: '',
    passengers: 1,
    tripType: 'oneWay'
  });

  // Search results storage
  private searchResults = new BehaviorSubject<any[]>([]);

  constructor(
    http: HttpClient,
    private routesService: RoutesService,
    private routeMapService: RouteMapService,
    private tripPlannerService: TripPlannerService
  ) {
    super(http);
  }

  /**
   * Get unique route locations for dropdowns (delegates to RoutesService)
   */
  getAllRouteLocations(): Observable<RoutesVO[]> {
    return this.routesService.getUniqueRouteLocations();
  }

  /**
   * Search for trips (delegates to TripPlannerService)
   */
  searchTrips(searchData: SearchCriteria): Observable<TripPlannerVO[]> {
    const params = {
      tripType: searchData.tripType || 'oneway',
      fromLoc: searchData.fromLocation,
      toLoc: searchData.toLocation,
      departureDate: searchData.departureDate,
      returnDate: searchData.returnDate
    };
    
    return this.tripPlannerService.searchTrips(params);
  }

  /**
   * Generate popular routes from fallback data (API removed)
   */
  generatePopularRoutes(): Observable<PopularRoute[]> {
    return new Observable(observer => {
      // Use fallback data directly since route-map API is removed
      console.log('Generating popular routes from fallback data (API call removed)');
      observer.next(this.getFallbackPopularRoutes());
      observer.complete();
    });
  }

  /**
   * Search criteria management
   */
  setSearchCriteria(criteria: SearchCriteria): void {
    // Persist to in-memory subject
    this.searchCriteria.next(criteria);
    // Also persist to localStorage so page reloads / new tabs can restore criteria
    try {
      localStorage.setItem('searchCriteria', JSON.stringify(criteria));
    } catch (e) {
      console.warn('Could not persist search criteria to localStorage', e);
    }
  }

  getSearchCriteria(): Observable<SearchCriteria> {
    return this.searchCriteria.asObservable();
  }

  getCurrentSearchCriteria(): SearchCriteria {
    // If the in-memory subject has meaningful data, return it
    const current = this.searchCriteria.value;
    if (current && (current.fromLocation || current.toLocation || current.departureDate)) {
      return current;
    }

    // Otherwise attempt to load from localStorage
    try {
      const raw = localStorage.getItem('searchCriteria');
      if (raw) {
        const parsed = JSON.parse(raw) as SearchCriteria;
        this.searchCriteria.next(parsed);
        return parsed;
      }
    } catch (e) {
      console.warn('Could not read search criteria from localStorage', e);
    }

    return this.searchCriteria.value;
  }

  /**
   * Search results management
   */
  setSearchResults(results: any[]): void {
    // persist in-memory
    this.searchResults.next(results);
    // persist to localStorage so reloads/new tabs can restore results
    try {
      localStorage.setItem('searchResults', JSON.stringify(results || []));
    } catch (e) {
      console.warn('Could not persist search results to localStorage', e);
    }
  }

  getSearchResults(): Observable<any[]> {
    return this.searchResults.asObservable();
  }

  getCurrentSearchResults(): any[] {
    const current = this.searchResults.value;
    if (Array.isArray(current) && current.length > 0) {
      return current;
    }

    try {
      const raw = localStorage.getItem('searchResults');
      if (raw) {
        const parsed = JSON.parse(raw);
        this.searchResults.next(parsed || []);
        return parsed || [];
      }
    } catch (e) {
      console.warn('Could not read search results from localStorage', e);
    }

    return this.searchResults.value;
  }

  /**
   * Selected trip management
   */
  private selectedTrip = new BehaviorSubject<TripPlannerVO | null>(null);

  setSelectedTrip(trip: TripPlannerVO): void {
    this.selectedTrip.next(trip);
  }

  getSelectedTrip(): Observable<TripPlannerVO | null> {
    return this.selectedTrip.asObservable();
  }

  getCurrentSelectedTrip(): TripPlannerVO | null {
    return this.selectedTrip.value;
  }

  /**
   * Selected seats persistence (simple in-memory + localStorage)
   */
  private selectedSeats = new BehaviorSubject<string[]>([]);

  setSelectedSeats(seats: string[]): void {
    this.selectedSeats.next(seats || []);
    try {
      localStorage.setItem('selectedSeats', JSON.stringify(seats || []));
    } catch (e) {
      console.warn('Could not persist selected seats', e);
    }
  }

  getSelectedSeats(): Observable<string[]> {
    return this.selectedSeats.asObservable();
  }

  getCurrentSelectedSeats(): string[] {
    const curr = this.selectedSeats.value;
    if (Array.isArray(curr) && curr.length > 0) return curr;
    try {
      const raw = localStorage.getItem('selectedSeats');
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        this.selectedSeats.next(parsed || []);
        return parsed || [];
      }
    } catch (e) {
      console.warn('Could not read selected seats from localStorage', e);
    }
    return curr;
  }

  /**
   * Utility methods that delegate to specialized services
   */
  getFromLocations(): Observable<string[]> {
    return this.routesService.getUniqueLocationNames();
  }

  getToLocations(): Observable<string[]> {
    return this.routesService.getUniqueLocationNames();
  }

  getRoutesBetweenLocations(fromLocation: string, toLocation: string): Observable<RouteMapVO[]> {
    return this.routeMapService.getRoutesBetweenLocations(fromLocation, toLocation);
  }

  getToLocationsFrom(fromLocation: string): Observable<string[]> {
    return this.routeMapService.getDestinationsFromLocation(fromLocation);
  }

  /**
   * Booking-specific utility methods
   */
  private calculateEstimatedPrice(distanceKm: number): number {
    const basePrice = 15;
    const pricePerKm = 0.8;
    return Math.round(basePrice + (distanceKm * pricePerKm));
  }

  private calculateEstimatedDuration(distanceKm: number): string {
    const averageSpeedKmh = 60;
    const durationHours = distanceKm / averageSpeedKmh;
    const hours = Math.floor(durationHours);
    const minutes = Math.round((durationHours - hours) * 60);
    
    return `${hours}h ${minutes}m`;
  }

  /**
   * Get fallback popular routes when backend is unavailable
   */
  private getFallbackPopularRoutes(): PopularRoute[] {
    return [
      { from: 'New York', to: 'Boston', price: 25, duration: '4h 30m', frequency: 8 },
      { from: 'Washington DC', to: 'New York', price: 35, duration: '5h 15m', frequency: 6 },
      { from: 'Philadelphia', to: 'Boston', price: 45, duration: '6h 20m', frequency: 4 },
      { from: 'Boston', to: 'Washington DC', price: 55, duration: '7h 45m', frequency: 3 },
      { from: 'New York', to: 'Philadelphia', price: 20, duration: '2h 15m', frequency: 12 },
      { from: 'Washington DC', to: 'Philadelphia', price: 30, duration: '3h 30m', frequency: 10 }
    ];
  }

  /**
   * Validate booking data before submission
   */
  validateBookingData(searchData: SearchCriteria): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!searchData.fromLocation) {
      errors.push('Please select a departure location');
    }

    if (!searchData.toLocation) {
      errors.push('Please select a destination');
    }

    if (searchData.fromLocation === searchData.toLocation) {
      errors.push('Departure and destination cannot be the same');
    }

    if (!searchData.departureDate) {
      errors.push('Please select a departure date');
    }

    if (searchData.tripType === 'roundTrip' && !searchData.returnDate) {
      errors.push('Please select a return date for round trip');
    }

    if (searchData.passengers < 1 || searchData.passengers > 10) {
      errors.push('Number of passengers must be between 1 and 10');
    }

    // Date validation
    const today = new Date();
    const departureDate = new Date(searchData.departureDate);
    
    if (departureDate < today) {
      errors.push('Departure date cannot be in the past');
    }

    if (searchData.returnDate) {
      const returnDate = new Date(searchData.returnDate);
      if (returnDate <= departureDate) {
        errors.push('Return date must be after departure date');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
