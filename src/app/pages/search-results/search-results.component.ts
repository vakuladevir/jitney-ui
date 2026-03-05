import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BookingService } from '../../services/booking.service';
import { VehicleService } from '../../services/vehicle.service';
import { FleetService } from '../../services/fleet.service';
import { TripSeaterService } from '../../services/tripSeater.service';
import { BudgetPlannerService } from '../../services/budgetPlanner.service';
import { DriverInfoService } from '../../services/driverInfo.service';
import { GalleyKitchenService } from '../../services/galleyKitchen.service';
import { VTypeMasterService } from '../../services/vTypeMaster.service';
import { VTypeMasterVO } from '../../model/vTypeMasterVO.model';
import { TripPlannerVO } from '../../model/tripPlannerVO.model';
import { BudgetPlannerVO } from 'src/app/model/budgetPlannerVO.model';
import { DriverInfoVO } from 'src/app/model/driverInfoVO.model';
import { FleetMaintenanceVO } from 'src/app/model/fleetMaintenanceVO.model';
import { GalleyKitchenVO } from 'src/app/model/galleyKitchenVO.model';
import { TripSeaterVO } from 'src/app/model/tripSeaterVO.model';
import { VehicleDetailsVO } from 'src/app/model/vehicleDetailsVO.model';

interface BusResult {
  id: string;
  operatorName: string;
  type: 'Standard' | 'Premium' | 'Luxury';
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  originalPrice?: number;
  seatsAvailable: number;
  rating: number;
  reviews: number;
  features: string[];
}

@Component({
  selector: 'app-search-results',
  templateUrl: './search-results.component.html',
  styleUrls: ['./search-results.component.scss']
})
export class SearchResultsComponent implements OnInit {
  searchParams: any;
  searchResults: TripPlannerVO[] = [];
  filteredResults: TripPlannerVO[] = [];
  isLoading = true;
  
  // Additional bus details
  vehicleDetails: VehicleDetailsVO[] = [];
  fleetMaintenance: FleetMaintenanceVO[] = [];
  tripSeaters: TripSeaterVO[] = [];
  budgetPlanners: BudgetPlannerVO[] = [];
  driverInfos: DriverInfoVO[] = [];
  galleyKitchenItems: GalleyKitchenVO[] = [];
  vTypeMasters: VTypeMasterVO[] = [];
  
  // Filters
  timeFilters = {
    morning: false,
    afternoon: false,
    evening: false
  };
  // Vehicle type split filters: AC vs Non A/C and Seater/Semi/Sleeper
  acFilters: { ac: boolean; nonac: boolean } = { ac: false, nonac: false };
  typeFilters: { seater: boolean; semi: boolean; sleeper: boolean } = { seater: false, semi: false, sleeper: false };
  // keys used for type-safe iteration
  typeKeys: Array<'seater'|'semi'|'sleeper'> = ['seater','semi','sleeper'];
  sortBy = 'price';

  // Default amenities shown for every trip (UI-level defaults)
  defaultAmenities = [
    { key: 'water', label: 'Water Bottle', icon: 'bi bi-cup', tooltip: 'Complimentary bottled water' },
    { key: 'blankets', label: 'Blankets', icon: 'bi bi-bed', tooltip: 'Warm blankets provided (on overnight trips)' },
    { key: 'wifi', label: 'Wi‑Fi', icon: 'bi bi-wifi', tooltip: 'Free onboard Wi‑Fi' }
  ];


  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private bookingService: BookingService,
    private vehicleService: VehicleService,
    private fleetService: FleetService,
    private tripSeaterService: TripSeaterService,
    private budgetPlannerService: BudgetPlannerService,
    private driverInfoService: DriverInfoService,
    private galleyKitchenService: GalleyKitchenService,
    private vTypeMasterService: VTypeMasterService
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      // Prefer Router navigation state (extras.state) when available — survives navigation and can be passed without showing params in URL
      const navState = (window && (window.history && (window.history.state && (window.history.state as any).searchCriteria)))
        ? (window.history.state as any).searchCriteria
        : (this.router.getCurrentNavigation()?.extras?.state as any)?.searchCriteria;

      if (navState) {
        // Use Router state and persist it via BookingService
        const criteria = navState as any;
        this.bookingService.setSearchCriteria(criteria);
        this.searchParams = {
          fromLocation: criteria?.fromLocation || '',
          toLocation: criteria?.toLocation || '',
          departureDate: criteria?.departureDate || '',
          returnDate: criteria?.returnDate || '',
          tripType: criteria?.tripType || '',
          passengers: (criteria?.passengers !== undefined) ? String(criteria.passengers) : '1',
          raw: navState
        };

        console.log('🔎 searchParams from Router state:', this.searchParams);
      } else if (!params || Object.keys(params).length === 0) {
        // Fall back to BookingService which itself loads from localStorage when needed
        const criteria = this.bookingService.getCurrentSearchCriteria();
        this.searchParams = {
          fromLocation: criteria?.fromLocation || '',
          toLocation: criteria?.toLocation || '',
          departureDate: criteria?.departureDate || '',
          returnDate: criteria?.returnDate || '',
          tripType: criteria?.tripType || '',
          passengers: (criteria?.passengers !== undefined) ? String(criteria.passengers) : '1',
          raw: params
        };
        console.log('🔎 searchParams from BookingService/localStorage:', this.searchParams);
      } else {
        // Normalize query param keys to the shape used by the template
        this.searchParams = {
          fromLocation: params['from'] || params['fromLocation'] || params['fromLoc'] || '',
          toLocation: params['to'] || params['toLocation'] || params['toLoc'] || '',
          departureDate: params['departure'] || params['departureDate'] || '',
          returnDate: params['return'] || params['returnDate'] || '',
          tripType: params['tripType'] || '',
          passengers: params['passengers'] || params['passengersCount'] || '1',
          // keep raw params for debugging if needed
          raw: params
        };

        console.log('🔎 Normalized searchParams from queryParams:', this.searchParams);
      }

      this.loadSearchResults();
    });
  }

  loadSearchResults(): void {
    this.isLoading = true;
    
    // Get search results from BookingService
    this.searchResults = this.bookingService.getCurrentSearchResults();
    
    if (this.searchResults.length === 0) {
      // If no results in service, redirect back to home
      console.warn('No search results found, redirecting to home');
      this.router.navigate(['/']);
      return;
    }
    
    console.log('Loaded search results:', this.searchResults);
    

    
    // Load additional bus details
    this.loadAdditionalBusDetails();
    
    this.filteredResults = [...this.searchResults];
    this.isLoading = false;
  }

  /**
   * Load additional bus details for search results
   */
  private loadAdditionalBusDetails(): void {
    // Load all additional details in parallel using individual subscriptions
    this.vehicleService.getAllVehicleDetails().subscribe({
      next: (vehicles) => {
        this.vehicleDetails = vehicles || [];
        console.log('🚗 Loaded vehicle details:', this.vehicleDetails);
        console.log('🔍 Trip vehicleId:', this.searchResults[0]?.vehicleId);
      },
      error: (error) => {
        console.error('Error loading vehicles:', error);
        this.vehicleDetails = [];
        console.log('🚗 Using fallback vehicle details:', this.vehicleDetails);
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
      next: (vTypes) => {
        this.vTypeMasters = vTypes || [];
        console.log('🚛 Loaded vType masters:', this.vTypeMasters);
      },
      error: (error) => {
        console.error('Error loading vehicle types:', error);
        this.vTypeMasters = [];
        console.log('🚛 Using fallback vType masters:', this.vTypeMasters);
      }
    });
    
    console.log('✅ Loading additional bus details...');
  }

  generateMockResults(): BusResult[] {
    return [
      {
        id: '1',
        operatorName: 'Jitney Express',
        type: 'Premium',
        departureTime: '08:00 AM',
        arrivalTime: '12:30 PM',
        duration: '4h 30m',
        price: 45,
        originalPrice: 55,
        seatsAvailable: 12,
        rating: 4.5,
        reviews: 245,
        features: ['Wi-Fi', 'AC', 'Charging Port', 'Refreshments']
      },
      {
        id: '2',
        operatorName: 'City Cruiser',
        type: 'Standard',
        departureTime: '10:15 AM',
        arrivalTime: '03:00 PM',
        duration: '4h 45m',
        price: 35,
        seatsAvailable: 8,
        rating: 4.2,
        reviews: 189,
        features: ['Wi-Fi', 'AC', 'Charging Port']
      },
      {
        id: '3',
        operatorName: 'Luxury Liner',
        type: 'Luxury',
        departureTime: '02:30 PM',
        arrivalTime: '06:45 PM',
        duration: '4h 15m',
        price: 75,
        seatsAvailable: 5,
        rating: 4.8,
        reviews: 98,
        features: ['Wi-Fi', 'AC', 'Charging Port', 'Refreshments', 'Entertainment', 'Reclining Seats']
      },
      {
        id: '4',
        operatorName: 'Jitney Express',
        type: 'Standard',
        departureTime: '06:45 PM',
        arrivalTime: '11:30 PM',
        duration: '4h 45m',
        price: 40,
        seatsAvailable: 15,
        rating: 4.3,
        reviews: 167,
        features: ['Wi-Fi', 'AC', 'Charging Port']
      },
      {
        id: '5',
        operatorName: 'Night Rider',
        type: 'Premium',
        departureTime: '11:00 PM',
        arrivalTime: '04:15 AM',
        duration: '5h 15m',
        price: 50,
        seatsAvailable: 0,
        rating: 4.1,
        reviews: 134,
        features: ['Wi-Fi', 'AC', 'Charging Port', 'Sleeper Seats']
      }
    ];
  }

  /**
   * Convert raw feature string into a small amenity object with icon + key
   */
  private featureToAmenity(feature: string) {
    const f = (feature || '').toLowerCase();

    if (f.includes('wi')) {
      return { key: 'wifi', label: 'Wi‑Fi', icon: 'bi bi-wifi', tooltip: 'Free onboard Wi‑Fi' };
    }
    if (f.includes('ac')) {
      return { key: 'ac', label: 'AC', icon: 'bi bi-snow', tooltip: 'Air-conditioned' };
    }
    if (f.includes('charge')) {
      return { key: 'charging', label: 'Charging Port', icon: 'bi bi-plug', tooltip: 'Power outlets at seats' };
    }
    if (f.includes('refresh') || f.includes('snack') || f.includes('drink')) {
      return { key: 'refresh', label: 'Refreshments', icon: 'bi bi-cup-straw', tooltip: 'Refreshments available' };
    }
    if (f.includes('sleeper') || f.includes('bed')) {
      return { key: 'blankets', label: 'Blankets', icon: 'bi bi-bed', tooltip: 'Blankets provided' };
    }

    // default fallback
    return { key: f.replace(/\s+/g, '-'), label: feature, icon: 'bi bi-check2', tooltip: feature };
  }

  /**
   * Return combined amenities for a bus — always includes defaultAmenities
   */
  getAmenities(bus: any) {
    const map: Record<string, any> = {};

    // start with defaults
    (this.defaultAmenities || []).forEach(a => map[a.key] = a);

    // add from bus.features if present
    if (Array.isArray(bus?.features)) {
      bus.features.forEach((f: string) => {
        const a = this.featureToAmenity(f);
        map[a.key] = a;
      });
    }

    // Also include sleeper seats info if present and not covered by features
    if (bus?.noOfSeats && bus.noOfSeats > 40) {
      map['extra-space'] = { key: 'extra-space', label: 'Extra Space', icon: 'bi bi-arrows-expand', tooltip: 'Spacious seating' };
    }

    return Object.values(map);
  }

  applyFilters(): void {
    let filtered = this.searchResults;



    // Time filter - extract time from srcStartDate
    if (this.timeFilters.morning || this.timeFilters.afternoon || this.timeFilters.evening) {
      filtered = filtered.filter(bus => {
        if (!bus.srcStartDate) return false;
        
        const date = new Date(bus.srcStartDate);
        const hour = date.getHours();
        
        // Morning: 6AM - 12PM (6-11), Afternoon: 12PM - 6PM (12-17), Evening: 6PM - 11PM (18-23)
        return (this.timeFilters.morning && hour >= 6 && hour < 12) ||
               (this.timeFilters.afternoon && hour >= 12 && hour < 18) ||
               (this.timeFilters.evening && hour >= 18 && hour <= 23);
      });
    }

    // Vehicle Type filters (split: AC/Non A/C and Seater/Semi/Sleeper)
    const acSelected = this.acFilters.ac || this.acFilters.nonac;
    const typeSelected = Object.values(this.typeFilters).some(Boolean);

    if (acSelected || typeSelected) {
      filtered = filtered.filter(bus => {
        const attrs = this.getVehicleAttributes(bus);

        // AC filter (if set)
        if (this.acFilters.ac && !attrs.isAc) return false;
        if (this.acFilters.nonac && attrs.isAc) return false;

        // Type filter (if set) - compare against normalized vehicle key primary (seater/semi/sleeper)
        if (typeSelected) {
          const selectedTypes = this.typeKeys.filter(k => this.typeFilters[k]);
          const key = this.getVehicleTypeKey(bus) || '';
          const primary = key.split('-')[1] || '';
          if (!selectedTypes.includes(primary as any)) return false;
        }

        return true;
      });
    }

    this.filteredResults = filtered;
  }

  sortResults(): void {
    this.filteredResults.sort((a, b) => {
      switch (this.sortBy) {
        case 'price':
          return (a.costPerSeat || 0) - (b.costPerSeat || 0);
        case 'departure':
          const aDate = new Date(a.srcStartDate);
          const bDate = new Date(b.srcStartDate);
          return aDate.getTime() - bDate.getTime();
        case 'duration':
          const aDuration = new Date(a.desEndDate).getTime() - new Date(a.srcStartDate).getTime();
          const bDuration = new Date(b.desEndDate).getTime() - new Date(b.srcStartDate).getTime();
          return aDuration - bDuration;
        case 'rating':
          // Since TripPlannerVO doesn't have rating, sort by tripPlannerId as fallback
          return b.tripPlannerId - a.tripPlannerId;
        default:
          return 0;
      }
    });
  }

  parseDuration(duration: string): number {
    const parts = duration.match(/(\d+)h\s*(\d+)m/);
    if (parts) {
      return parseInt(parts[1]) * 60 + parseInt(parts[2]);
    }
    return 0;
  }

  /**
   * Calculate duration between two date strings
   */
  getDuration(startDate: string, endDate: string): string {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffMs = end.getTime() - start.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    } else {
      return `${diffMinutes}m`;
    }
  }

  /**
   * Get CSS class for trip status badge
   */
  getStatusBadgeClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'active':
      case 'confirmed':
        return 'badge-success';
      case 'pending':
        return 'badge-warning';
      case 'cancelled':
        return 'badge-danger';
      default:
        return 'badge-secondary';
    }
  }

  getBusTypeBadgeClass(type: string): string {
    switch (type) {
      case 'Standard':
        return 'badge-standard';
      case 'Premium':
        return 'badge-premium';
      case 'Luxury':
        return 'badge-luxury';
      default:
        return 'badge-standard';
    }
  }

  getFeatureIcon(feature: string): string {
    const iconMap: { [key: string]: string } = {
      'Wi-Fi': 'bi bi-wifi',
      'AC': 'bi bi-thermometer-snow',
      'Charging Port': 'bi bi-lightning-charge-fill',
      'Refreshments': 'bi bi-cup-hot-fill',
      'Entertainment': 'bi bi-play-circle-fill',
      'Reclining Seats': 'bi bi-house-fill',
      'Sleeper Seats': 'bi bi-moon-fill'
    };
    return iconMap[feature] || 'bi bi-check-circle-fill';
  }

  getStarsArray(rating: number): number[] {
    return Array(Math.floor(rating)).fill(0);
  }

  /**
   * Get formatted departure time
   */
  getDepartureTime(trip: TripPlannerVO): string {
    if (!trip.srcStartDate) return 'N/A';
    const date = new Date(trip.srcStartDate);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      hour12: true 
    });
  }

  /**
   * Get formatted arrival time
   */
  getArrivalTime(trip: TripPlannerVO): string {
    if (!trip.desEndDate) return 'N/A';
    const date = new Date(trip.desEndDate);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      hour12: true 
    });
  }

  /**
   * Calculate trip duration
   */
  getTripDuration(trip: TripPlannerVO): string {
    if (!trip.srcStartDate || !trip.desEndDate) return 'N/A';
    
    const start = new Date(trip.srcStartDate);
    const end = new Date(trip.desEndDate);
    const durationMs = end.getTime() - start.getTime();
    
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  }

  /**
   * Get vehicle type name by matching vehicleId with vehicle details
   */
  getVehicleTypeName(trip: TripPlannerVO): string {
    // Defensive checks
    if (!trip || !this.vehicleDetails || !this.vTypeMasters) {
      console.log('Missing trip, vehicleDetails or vTypeMasters in getVehicleTypeName');
      return 'Standard';
    }

    // Find vehicle by vehicleId
    const vehicle = this.vehicleDetails.find(v => v.vehicleId === trip.vehicleId);
    if (!vehicle) {
      console.log(`Vehicle not found for vehicleId: ${trip.vehicleId}`, { vehicleId: trip.vehicleId });
      return 'Standard';
    }

    // Some payloads store the type id as vtypeId or vTypeId - handle both
    const anyVehicle: any = vehicle as any;
    const vtypeId = anyVehicle.vtypeId ?? anyVehicle.vTypeId ?? anyVehicle.vtypeID ?? null;

    if (vtypeId != null) {
      const vt = this.vTypeMasters.find(v => v.vtypeId === Number(vtypeId));
      if (vt) {
        return vt.vtypeName;
      }
      console.log(`vType master not found for id ${vtypeId}`, { vtypeId, available: this.vTypeMasters.map(x => x.vtypeId) });
    }

    // Fallback: if vehicle has a vehicleType string, try to match by name
    if (anyVehicle.vehicleType) {
      const vtByName = this.vTypeMasters.find(v => v.vtypeName.toLowerCase() === String(anyVehicle.vehicleType).toLowerCase());
      if (vtByName) return vtByName.vtypeName;
    }

    // Final fallback to vehicle.vehicleType or generic
    return anyVehicle.vehicleType || 'Standard';
  }

  /**
   * Get vehicleType (string) from VTypeMaster (e.g., 'Seater', 'Sleeper', 'AC')
   */
  getVehicleType(trip: TripPlannerVO): string {
    if (!trip || !this.vehicleDetails || !this.vTypeMasters) return '';

    const vehicle = this.vehicleDetails.find(v => v.vehicleId === trip.vehicleId);
    if (!vehicle) return '';

    const anyVehicle: any = vehicle as any;
    const vtypeId = anyVehicle.vtypeId ?? anyVehicle.vTypeId ?? anyVehicle.vtypeID ?? null;

    if (vtypeId != null) {
      const vt = this.vTypeMasters.find(v => v.vtypeId === Number(vtypeId));
      if (vt && vt.vehicleType) return vt.vehicleType;
    }

    // if not found by id, attempt to match by name
    if (anyVehicle.vehicleType) {
      return anyVehicle.vehicleType;
    }

    return '';
  }

  /**
   * Return normalized attributes for vehicle (isAc, types[])
   */
  public getVehicleAttributes(bus: any): { isAc: boolean; types: string[] } {
    const types: string[] = [];
    let isAc = false;

    // Check vType master first
    try {
      const vehicle = this.vehicleDetails.find((v: any) => v.vehicleId === bus.vehicleId);
      const vtypeId = vehicle?.vTypeId ?? vehicle?.vTypeId ?? null;
      if (vtypeId != null) {
        const vt = this.vTypeMasters.find(v => v.vtypeId === Number(vtypeId));
        if (vt && vt.vehicleType) {
          const s = String(vt.vehicleType).toLowerCase();
          if (s.includes('ac') || s.includes('a/c')) isAc = true;
          if (s.includes('seater')) types.push('seater');
          if (s.includes('semi') || s.includes('semi-sleeper') || s.includes('semi sleeper')) types.push('semi');
          if (s.includes('sleeper')) types.push('sleeper');
        }
      }
    } catch (e) {
      // ignore
    }

    // Fallback: check vehicle object fields
    try {
      const vehicle = this.vehicleDetails.find((v: any) => v.vehicleId === bus.vehicleId) as any;
      if (vehicle?.vehicleType) {
        const s = String(vehicle.vehicleType).toLowerCase();
        if (s.includes('ac') || s.includes('a/c')) isAc = true;
        if (s.includes('seater')) types.push('seater');
        if (s.includes('semi')) types.push('semi');
        if (s.includes('sleeper')) types.push('sleeper');
      }
    } catch (e) {}

    // Check features list
    if (Array.isArray(bus.features)) {
      const f = bus.features.join(' ').toLowerCase();
      if (f.includes('ac') || f.includes('air')) isAc = true;
      if (f.includes('sleeper')) types.push('sleeper');
      if (f.includes('reclin') || f.includes('seater')) types.push('seater');
      if (f.includes('semi')) types.push('semi');
    }

    // dedupe types
    const deduped = Array.from(new Set(types));
    return { isAc, types: deduped };
  }

  /**
   * Compute a normalized vehicle type key used for filtering: 'ac-seater', 'nonac-sleeper', etc.
   */
  getVehicleTypeKey(bus: any): string {
    const attrs = this.getVehicleAttributes(bus);
    // prioritize types: sleeper > semi > seater
    let primary = 'seater';
    if (attrs.types.includes('sleeper')) primary = 'sleeper';
    else if (attrs.types.includes('semi')) primary = 'semi';

    const prefix = attrs.isAc ? 'ac' : 'nonac';
    return `${prefix}-${primary}`;
  }

  expandedBusId: any = null;

  selectBus(bus: TripPlannerVO): void {
    // Store selected trip and navigate to booking page
    console.log('Selected trip:', bus);
    this.bookingService.setSelectedTrip(bus);
    
    this.router.navigate(['/booking'], {
      state: {
        trip: bus,
        searchParams: this.searchParams
      }
    });
  }

  viewBusDetails(bus: TripPlannerVO): void {
    // Toggle details panel for debugging vehicle type key
    if (this.expandedBusId === bus.tripPlannerId) {
      this.expandedBusId = null;
    } else {
      this.expandedBusId = bus.tripPlannerId;
      console.log('🔍 Vehicle key for trip', bus.tripPlannerId, this.getVehicleTypeKey(bus));
    }
  }

  formatVehicleKey(key: string): string {
    if (!key) return '';
    const [prefix, primary] = String(key).split('-');
    const prefixLabel = (prefix === 'ac') ? 'A/C' : 'Non A/C';
    const primaryLabel = (primary === 'seater') ? 'Seater' : (primary === 'semi') ? 'Semi Sleeper' : (primary === 'sleeper') ? 'Sleeper' : primary;
    return `${prefixLabel} - ${primaryLabel}`;
  }

  getActiveFiltersCount(): number {
    let count = 0;
    if (this.timeFilters.morning) count++;
    if (this.timeFilters.afternoon) count++;
    if (this.timeFilters.evening) count++;
    count += (this.acFilters.ac ? 1 : 0) + (this.acFilters.nonac ? 1 : 0);
    count += Object.values(this.typeFilters).filter(Boolean).length;
    return count;
  }

  clearFilters(): void {
    this.timeFilters = { morning: false, afternoon: false, evening: false };
    this.acFilters = { ac: false, nonac: false };
    this.typeFilters = { seater: false, semi: false, sleeper: false };
    this.applyFilters();
  }

  modifySearch(): void {
    this.router.navigate(['/']);
  }
}
