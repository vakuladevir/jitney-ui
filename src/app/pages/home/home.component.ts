import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { BookingService, PopularRoute } from '../../services/booking.service';
import { RoutesService } from '../../services/routes.service';
import { RouteMapService } from '../../services/route-map.service';
import { TripPlannerService } from '../../services/trip-planner.service';
import { VehicleService } from '../../services/vehicle.service';
import { FleetService } from '../../services/fleet.service';
import { TripSeaterService } from '../../services/tripSeater.service';
import { BudgetPlannerService } from '../../services/budgetPlanner.service';
import { DriverInfoService } from '../../services/driverInfo.service';
import { GalleyKitchenService } from '../../services/galleyKitchen.service';
import { VTypeMasterService } from '../../services/vTypeMaster.service';
import { VTypeMasterVO } from '../../model/vTypeMasterVO.model';
import { RouteMapVO } from '../../model/routeMapVO.model';
import { RoutesVO } from '../../model/routesVO.model';
import { TripPlannerVO } from '../../model/tripPlannerVO.model';
import { VehicleDetailsVO } from 'src/app/model/vehicleDetailsVO.model';
import { FleetMaintenanceVO } from 'src/app/model/fleetMaintenanceVO.model';
import { TripSeaterVO } from 'src/app/model/tripSeaterVO.model';
import { BudgetPlannerVO } from 'src/app/model/budgetPlannerVO.model';
import { DriverInfoVO } from 'src/app/model/driverInfoVO.model';
import { GalleyKitchenVO } from 'src/app/model/galleyKitchenVO.model';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  searchForm: FormGroup;
  isSearching = false;
  isLoadingData = false;
  
  // Date restrictions
  minDate: string = new Date().toISOString().split('T')[0];
  
  // Dynamic data from backend
  availableLocations: string[] = [];
  fromLocations: string[] = [];
  toLocations: string[] = [];
  allRouteLocations: string[] = [];
  
  // Route details for dropdowns - both use the same data
  fromRouteDetails: RoutesVO[] = [];
  toRouteDetails: RoutesVO[] = [];
  allRouteDetails: RoutesVO[] = [];
  
  routeMaps: RouteMapVO[] = [];
  tripPlanners: TripPlannerVO[] = [];
  
  // Popular routes will be generated from backend data
  popularRoutes: PopularRoute[] = [];
  
  // Search results
  searchResults: TripPlannerVO[] = [];
  isShowingResults = false;
  
  // Additional bus details
  vehicleDetails: VehicleDetailsVO[] = [];
  fleetMaintenance: FleetMaintenanceVO[] = [];
  tripSeaters: TripSeaterVO[] = [];
  budgetPlanners: BudgetPlannerVO[] = [];
  driverInfos: DriverInfoVO[] = [];
  galleyKitchenItems: GalleyKitchenVO[] = [];
  vTypeMasters: VTypeMasterVO[] = [];

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private bookingService: BookingService,
    private routesService: RoutesService,
    private routeMapService: RouteMapService,
    private tripPlannerService: TripPlannerService,
    private vehicleService: VehicleService,
    private fleetService: FleetService,
    private tripSeaterService: TripSeaterService,
    private budgetPlannerService: BudgetPlannerService,
    private driverInfoService: DriverInfoService,
    private galleyKitchenService: GalleyKitchenService,
    private vTypeMasterService: VTypeMasterService
  ) {
    this.searchForm = this.formBuilder.group({
      tripType: ['oneWay', Validators.required],
      fromLocation: ['', Validators.required],
      toLocation: ['', Validators.required],
      departureDate: ['', [Validators.required, this.departureDateValidator.bind(this)]],
      returnDate: ['']
    });
  }

  ngOnInit(): void {
    this.initializeForm();
    this.loadBackendData();
  }

  /**
   * Custom validator for departure date
   */
  departureDateValidator(control: any) {
    if (!control.value) {
      return null; // Don't validate empty values, let required validator handle that
    }

    const today = new Date();
    const selectedDate = new Date(control.value);
    
    // Reset time to compare only dates
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      return { departureDateInvalid: { message: 'Departure date cannot be in the past' } };
    }

    return null;
  }

  /**
   * Custom validator for return date - only checks for past dates
   */
  returnDateValidator(control: any) {
    if (!control.value) {
      return null; // Don't validate empty values, let required validator handle that
    }

    const today = new Date();
    const selectedDate = new Date(control.value);

    // Reset time to compare only dates
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);

    // Must not be in the past (relative to today)
    if (selectedDate < today) {
      return { returnDatePast: { message: 'Return date cannot be in the past' } };
    }

    // If a departure date exists, return date must be >= departure date
    const departureDateVal = this.searchForm?.get('departureDate')?.value;
    if (departureDateVal) {
      const depDate = new Date(departureDateVal);
      depDate.setHours(0, 0, 0, 0);
      if (selectedDate < depDate) {
        return { returnBeforeDeparture: { message: 'Return date must be the same as or after departure date' } };
      }
    }

    return null;
  }

  private initializeForm(): void {
    // Set minimum date to today and initialize departure date
    this.minDate = new Date().toISOString().split('T')[0];
    
    const departureDateControl = this.searchForm.get('departureDate');
    if (departureDateControl) {
      departureDateControl.setValue(this.minDate);
    }

    // Watch for trip type changes
    this.searchForm.get('tripType')?.valueChanges.subscribe(value => {
      const returnDateControl = this.searchForm.get('returnDate');
      if (value === 'roundTrip') {
        returnDateControl?.setValidators([Validators.required, this.returnDateValidator.bind(this)]);
      } else {
        returnDateControl?.clearValidators();
        returnDateControl?.setValue('');
      }
      returnDateControl?.updateValueAndValidity();
    });

    // When departure date changes, re-validate return date so the "min" and validator stay in sync
    this.searchForm.get('departureDate')?.valueChanges.subscribe(() => {
      const returnDateControl = this.searchForm.get('returnDate');
      // Update validity to re-run returnDateValidator which checks against departure date
      returnDateControl?.updateValueAndValidity();
    });

    // No filtering needed - both dropdowns will always show the same data
  }

  /**
   * Return minimum allowed return date string for the template `min` binding.
   * If user has picked a departure date, use that; otherwise use today's date.
   */
  getReturnMin(): string {
    const dep = this.searchForm.get('departureDate')?.value;
    return dep ? dep : this.minDate;
  }

  private loadBackendData(): void {
    this.isLoadingData = true;
    
    // Load all unique route locations from Routes API for both dropdowns
    this.routesService.getUniqueRouteLocations().subscribe({
      next: (routeDetails) => {
        // Store all route details
        this.allRouteDetails = routeDetails;
        
        // Both FROM and TO dropdowns show the same data - no filtering
        this.fromRouteDetails = [...routeDetails];
        this.toRouteDetails = [...routeDetails];
        
        // Extract location names for backward compatibility
        this.fromLocations = routeDetails.map(route => route.routeLocation);
        this.toLocations = routeDetails.map(route => route.routeLocation);
        this.availableLocations = [...this.fromLocations];
        
        console.log('✅ Loaded locations successfully:', this.fromLocations.length, 'items');
        console.log('FROM locations:', this.fromLocations);
        console.log('TO locations:', this.toLocations);
        
        // Load additional data for popular routes
        this.loadRouteDetails();
      },
      error: (error) => {
        console.error('❌ Error loading route locations from Routes API:', error);
        this.isLoadingData = false;
        this.loadFallbackData();
      }
    });
  }

  private loadRouteDetails(): void {
    // Load route maps from fallback data (API removed)
    this.routeMapService.getAllRouteMaps().subscribe({
      next: (routeMaps: RouteMapVO[]) => {
        this.routeMaps = routeMaps;
        this.generatePopularRoutes(routeMaps);
        this.isLoadingData = false;
      },
      error: (error: any) => {
        console.error('Error loading route details fallback data:', error);
        this.isLoadingData = false;
        // Generate empty popular routes if even fallback fails
        this.popularRoutes = [];
      }
    });

    // Load trip planners for additional trip information
    this.tripPlannerService.getAllTripPlanners().subscribe({
      next: (tripPlanners: TripPlannerVO[]) => {
        this.tripPlanners = tripPlanners;
        this.enhancePopularRoutesWithTripData(tripPlanners);
      },
      error: (error: any) => {
        console.error('Error loading trip planners:', error);
      }
    });
  }

  private extractLocations(routeMaps: RouteMapVO[]): void {
    const locations = new Set<string>();
    routeMaps.forEach(route => {
      if (route.fromLocation) locations.add(route.fromLocation);
      if (route.toLocation) locations.add(route.toLocation);
    });
    
    this.availableLocations = Array.from(locations).sort();
    this.fromLocations = [...this.availableLocations];
    this.toLocations = [...this.availableLocations];
  }



  private generatePopularRoutes(routeMaps: RouteMapVO[]): void {
    // Generate popular routes from backend data
    this.popularRoutes = routeMaps
      .slice(0, 6) // Take first 6 routes as popular
      .map(route => ({
        from: route.fromLocation,
        to: route.toLocation,
        price: this.calculateEstimatedPrice(route.distanceKm || 0),
        duration: this.calculateEstimatedDuration(route.distanceKm || 0),
        frequency: Math.floor(Math.random() * 10) + 3 // Random frequency for now
      }));
  }

  private enhancePopularRoutesWithTripData(tripPlanners: TripPlannerVO[]): void {
    // Enhance popular routes with actual trip planner data if available
    this.popularRoutes = this.popularRoutes.map(route => {
      const matchingTrip = tripPlanners.find(trip => 
        trip.fromLoc === route.from && trip.toLoc === route.to
      );
      
      if (matchingTrip) {
        return {
          ...route,
          // You can enhance with actual trip data from backend
          duration: this.calculateTripDuration(matchingTrip),
          // price: matchingTrip.fare || route.price, // Uncomment if fare is available
        };
      }
      
      return route;
    });
  }

  private calculateEstimatedPrice(distanceKm: number): number {
    // Simple pricing calculation: base price + distance-based pricing
    const basePrice = 15;
    const pricePerKm = 0.8;
    return Math.round(basePrice + (distanceKm * pricePerKm));
  }

  private calculateEstimatedDuration(distanceKm: number): string {
    // Simple duration calculation: assuming average speed of 60 km/h
    const averageSpeedKmh = 60;
    const durationHours = distanceKm / averageSpeedKmh;
    const hours = Math.floor(durationHours);
    const minutes = Math.round((durationHours - hours) * 60);
    
    return `${hours}h ${minutes}m`;
  }

  private calculateTripDuration(trip: TripPlannerVO): string {
    // Calculate duration from trip planner data
    // This is a placeholder - adjust based on your actual trip data structure
    return '4h 30m'; // Default duration
  }

  private loadFallbackData(): void {
    // Use fallback data from services
    this.allRouteDetails = this.routesService.getFallbackRoutes();
    this.fromRouteDetails = [...this.allRouteDetails];
    this.toRouteDetails = [...this.allRouteDetails];
    
    // Extract location names
    this.fromLocations = this.allRouteDetails.map(route => route.routeLocation);
    this.toLocations = [...this.fromLocations];
    this.availableLocations = [...this.fromLocations];
    
    console.log('Loaded fallback data - TO route details:', this.toRouteDetails.length, 'items');
    
    // Generate popular routes from booking service
    this.bookingService.generatePopularRoutes().subscribe({
      next: (popularRoutes: PopularRoute[]) => {
        this.popularRoutes = popularRoutes;
      },
      error: (error: any) => {
        console.error('Error loading fallback popular routes:', error);
        this.popularRoutes = [];
      }
    });
  }

  get isRoundTrip(): boolean {
    return this.searchForm.get('tripType')?.value === 'roundTrip';
  }

  swapLocations(): void {
    const fromLocation = this.searchForm.get('fromLocation')?.value;
    const toLocation = this.searchForm.get('toLocation')?.value;
    
    this.searchForm.patchValue({
      fromLocation: toLocation,
      toLocation: fromLocation
    });
  }

  onSearch(): void {
    if (this.searchForm.valid) {
      this.isSearching = true;
      this.isShowingResults = false;
      
      const formData = this.searchForm.value;
      // passengers dropdown removed — default to 1 passenger unless explicitly provided elsewhere
      const passengers = formData.passengers || '1';
      const tripTypeMap: any = { oneWay: 'oneway', roundTrip: 'roundtrip', bulkTrip: 'bulk' };
      const searchData = {
        // Map UI trip type to API expected value; default to form value if not mapped
        tripType: tripTypeMap[formData.tripType] || formData.tripType,
        fromLoc: this.getLocationWithCode(formData.fromLocation),
        toLoc: this.getLocationWithCode(formData.toLocation),
        departureDate: this.formatDateForApi(formData.departureDate),
        returnDate: formData.returnDate ? this.formatDateForApi(formData.returnDate) : undefined
      };
      
      console.log('🔎 HomeComponent search initiated with form data:', formData);
      console.log('🔎 HomeComponent search data prepared:', searchData);
      
      // Call the trip planner API to search for buses
      this.tripPlannerService.searchTrips(searchData).subscribe({
        next: (trips: TripPlannerVO[]) => {
          console.log('✅ Search results from API:', trips);
          
          // Build explicit SearchCriteria and persist (BookingService now persists to localStorage)
          const criteria = {
            fromLocation: formData.fromLocation,
            toLocation: formData.toLocation,
            departureDate: formData.departureDate,
            returnDate: formData.returnDate || undefined,
            passengers: Number(passengers),
            tripType: formData.tripType
          };

          this.bookingService.setSearchCriteria(criteria);
          this.bookingService.setSearchResults(trips);
          
          if (trips.length > 0) {
            console.log('🎯 Found trips, navigating to search results page');
            // Navigate to search results page and pass criteria in Router state (also persisted in localStorage)
            this.router.navigate(['/search-results'], { state: { searchCriteria: criteria } });
          } else {
            console.log('⚠️ No trips found matching the search criteria');
            alert('No buses found for your search criteria. Please try different dates or locations.');
          }
          
          this.isSearching = false;
        },
        error: (error: any) => {
          console.error('❌ Error searching for trips:', error);
          this.isSearching = false;
          
          // Show user-friendly error message
          alert('Sorry, we could not find any buses for your search criteria. Please try different dates or locations.');
        }
      });
    } else {
      console.log('❌ Search form is invalid');
      this.markFormGroupTouched();
    }
  }
  
  /**
   * Load additional bus details for search results
   */
  private loadAdditionalBusDetails(): void {
    // Load all additional details in parallel using individual subscriptions for now
    // This ensures proper error handling and loading states
    
    this.vehicleService.getAllVehicleDetails().subscribe({
      next: (vehicles) => this.vehicleDetails = vehicles || [],
      error: (error) => {
        console.error('Error loading vehicles:', error);
        this.vehicleDetails = [];
      }
    });
    
    this.fleetService.getAllFleetMaintenance().subscribe({
      next: (fleet) => this.fleetMaintenance = fleet || [],
      error: (error) => {
        console.error('Error loading fleet maintenance:', error);
        this.fleetMaintenance = [];
      }
    });
    
    this.tripSeaterService.getAllTripSeaters().subscribe({
      next: (seaters) => this.tripSeaters = seaters || [],
      error: (error) => {
        console.error('Error loading trip seaters:', error);
        this.tripSeaters = [];
      }
    });
    
    this.budgetPlannerService.getAllBudgetPlanners().subscribe({
      next: (budget) => this.budgetPlanners = budget || [],
      error: (error) => {
        console.error('Error loading budget planners:', error);
        this.budgetPlanners = [];
      }
    });
    
    this.driverInfoService.getAllDriverInfo().subscribe({
      next: (drivers) => this.driverInfos = drivers || [],
      error: (error) => {
        console.error('Error loading driver info:', error);
        this.driverInfos = [];
      }
    });
    
    this.galleyKitchenService.getAllGalleyKitchenItems().subscribe({
      next: (galley) => this.galleyKitchenItems = galley || [],
      error: (error) => {
        console.error('Error loading galley kitchen items:', error);
        this.galleyKitchenItems = [];
      }
    });
    
    this.vTypeMasterService.getAllVTypeMasters().subscribe({
      next: (vTypes) => this.vTypeMasters = vTypes || [],
      error: (error) => {
        console.error('Error loading vehicle types:', error);
        this.vTypeMasters = [];
      }
    });
    
    console.log('✅ Loading additional bus details...');
  }
  
  /**
   * Load fallback bus details when APIs are unavailable
   */
  private loadFallbackBusDetails(): void {
    this.vehicleDetails = [];
    this.fleetMaintenance = [];
    this.tripSeaters = [];
    this.budgetPlanners = [];
    this.driverInfos = [];
    this.galleyKitchenItems = [];
    this.vTypeMasters = [];
    
    console.log('✅ Loaded fallback bus details');
  }
  
  /**
   * Get location with code format (e.g., "Chennai-CN")
   */
  private getLocationWithCode(locationName: string): string {
    console.log('🌍 getLocationWithCode called for:', locationName);
    console.log('🌍 Available route details:', this.allRouteDetails);
    
    const routeDetail = this.allRouteDetails.find(route => route.routeLocation === locationName);
    console.log('🌍 Found route detail:', routeDetail);
    
    if (routeDetail && routeDetail.routeLocShort) {
      const result = `${routeDetail.routeLocation}-${routeDetail.routeLocShort}`;
      console.log('🌍 Returning location with code:', result);
      return result;
    }
    
    console.log('🌍 No route detail found, returning original:', locationName);
    return locationName;
  }
  
  /**
   * Format date for API (keep as YYYY-MM-DD format)
   */
  private formatDateForApi(dateString: string): string {
    console.log('📅 formatDateForApi input:', dateString);
    
    // Just return the date as-is since HTML date input gives us YYYY-MM-DD format
    // and we only compare the date part anyway
    console.log('📅 formatDateForApi result:', dateString);
    return dateString;
  }
  
  /**
   * Mark all form fields as touched to show validation errors
   */
  private markFormGroupTouched(): void {
    Object.keys(this.searchForm.controls).forEach(key => {
      const control = this.searchForm.get(key);
      control?.markAsTouched();
    });
  }
  
  /**
   * Get vehicle details for a specific trip
   */
  getVehicleForTrip(tripId: number): VehicleDetailsVO | undefined {
    const trip = this.searchResults.find(t => t.tripPlannerId === tripId);
    if (!trip) return undefined;
    
    return this.vehicleDetails.find(v => v.vehicleId === trip.vehicleId);
  }
  
  /**
   * Get driver info for a specific trip
   */
  getDriverForTrip(tripId: number): DriverInfoVO | undefined {
    const trip = this.searchResults.find(t => t.tripPlannerId === tripId);
    if (!trip) return undefined;
    
    return this.driverInfos.find(d => d.driverId === trip.driverId);
  }
  

  
  /**
   * Clear search results and show booking form again
   */
  clearResults(): void {
    this.isShowingResults = false;
    this.searchResults = [];
  }

  bookRoute(route: PopularRoute): void {
    // Pre-fill form with route data using actual location names
    this.searchForm.patchValue({
      fromLocation: route.from,
      toLocation: route.to
    });
    
    // Scroll to booking form
    const bookingCard = document.querySelector('.booking-card');
    if (bookingCard) {
      bookingCard.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // Helper method to get route details by location name
  getRouteDetailsByLocation(locationName: string, routeDetailsList: RoutesVO[]): RoutesVO | undefined {
    return routeDetailsList.find(route => route.routeLocation === locationName);
  }

  // Helper method to format location display text
  formatLocationDisplay(routeDetail: RoutesVO): string {
    let display = routeDetail.routeLocation;
    
    if (routeDetail.routeLocShort && routeDetail.routeLocShort !== routeDetail.routeLocation) {
      display += ` (${routeDetail.routeLocShort})`;
    }
    
    if (routeDetail.routeState) {
      display += ` - ${routeDetail.routeState}`;
    }
    
    return display;
  }

  /**
   * Get available seats for a specific trip
   * For now, returns total seats as we don't have booking status info
   * TODO: Integrate with actual seat booking data when available
   */
  getAvailableSeatsForTrip(tripId: number): number {
    const trip = this.searchResults.find(t => t.tripPlannerId === tripId);
    if (!trip) {
      return 0;
    }

    // For now, assume all seats are available
    // In a real system, this would check against actual bookings
    const totalSeats = trip.noOfSeats || 0;
    
    // You could add logic here to reduce available seats based on:
    // - Existing bookings from a booking service
    // - Reserved seats
    // - Maintenance holds, etc.
    
    // For demo purposes, let's show some seats as booked (random simulation)
    const simulatedBookedSeats = Math.floor(Math.random() * (totalSeats * 0.3)); // Up to 30% booked
    const availableSeats = totalSeats - simulatedBookedSeats;
    
    return Math.max(1, availableSeats); // Always show at least 1 seat available for demo
  }
}
