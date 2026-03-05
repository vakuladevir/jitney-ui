# Service Architecture Documentation

## Overview
The application has been reorganized into a clean, modular service architecture with clear separation of concerns. Each service is responsible for a specific domain and API endpoint.

## Service Structure

### 1. BaseApiService (`base-api.service.ts`)
**Purpose**: Abstract base class providing common HTTP functionality
**Responsibilities**:
- Generic HTTP methods (GET, POST, PUT, DELETE)
- Centralized error handling with retry logic
- Consistent API base URL management
- Health check functionality

**Key Features**:
- Automatic retry on failed requests
- Comprehensive error logging
- Type-safe generic methods
- Standardized error responses

### 2. RoutesService (`routes.service.ts`)
**Purpose**: Handles all Routes API operations (`/api/routes/getAll`)
**Responsibilities**:
- Fetch all route data
- Provide unique route locations for dropdowns
- Route search and filtering functionality
- Fallback data management

**Key Methods**:
- `getAllRoutes()`: Get all routes from API
- `getUniqueRouteLocations()`: Get unique routes for dropdowns
- `getUniqueLocationNames()`: Get location names only
- `searchRoutes(term)`: Search routes by text
- `getFallbackRoutes()`: Fallback data when API unavailable

### 3. RouteMapService (`route-map.service.ts`)
**Purpose**: Handles Route Map operations using fallback data (API removed)
**Responsibilities**:
- Manage route connections between locations using static data
- Calculate distances and route availability
- Popular route generation
- Route validation

**Key Methods**:
- `getAllRouteMaps()`: Get all route maps from fallback data
- `getRoutesBetweenLocations(from, to)`: Find routes between locations
- `getDestinationsFromLocation(from)`: Get available destinations
- `routeExists(from, to)`: Check if route exists
- `getPopularRoutes(limit)`: Get popular routes
- `getFallbackRouteMaps()`: Static route data (now primary source)

### 4. TripPlannerService (`trip-planner.service.ts`)
**Purpose**: Handles Trip Planner API operations (`/api/trip-planner/getAll`, `/search`)
**Responsibilities**:
- Trip search functionality
- Trip scheduling and planning
- Popular destination analysis
- Price and duration calculations

**Key Methods**:
- `getAllTripPlanners()`: Get all trip data
- `searchTrips(criteria)`: Search trips with filters
- `getTripsBetweenLocations(from, to)`: Get trips between locations
- `getPopularDestinations(limit)`: Most popular destinations
- `calculateTripDuration(trip)`: Duration calculations
- `getFallbackTripPlanners()`: Fallback trip data

### 5. BookingService (`booking.service.ts`) - Refactored
**Purpose**: Core booking functionality and search criteria management
**Responsibilities**:
- Search criteria state management
- Booking validation
- Coordination between services
- Popular routes generation

**Key Methods**:
- `setSearchCriteria(criteria)`: Store search data
- `getSearchCriteria()`: Retrieve search data
- `searchTrips(criteria)`: Coordinate trip search
- `generatePopularRoutes()`: Generate popular routes from data
- `validateBookingData(criteria)`: Validate booking form
- `getAllRouteLocations()`: Delegate to RoutesService

## Benefits of New Architecture

### 1. **Separation of Concerns**
- Each service has a single, well-defined responsibility
- Clear boundaries between different API domains
- Easier to maintain and extend

### 2. **Reusability**
- Services can be used independently across components
- Common functionality centralized in BaseApiService
- Consistent patterns across all services

### 3. **Testability**
- Each service can be unit tested independently
- Mock services easily for component testing
- Clear interfaces and dependencies

### 4. **Error Handling**
- Centralized error handling in BaseApiService
- Consistent error responses across all services
- Automatic retry logic for failed requests

### 5. **Scalability**
- Easy to add new services following the same pattern
- Services can be optimized independently
- Clear API boundaries for future microservices migration

## Usage Examples

### In Components:
```typescript
// Inject specific services needed
constructor(
  private routesService: RoutesService,
  private routeMapService: RouteMapService,
  private bookingService: BookingService
) {}

// Use specialized methods
this.routesService.getUniqueRouteLocations().subscribe(routes => {
  // Handle route data
});

this.routeMapService.getDestinationsFromLocation('New York').subscribe(destinations => {
  // Handle destinations
});

this.bookingService.setSearchCriteria(searchData);
```

### Error Handling:
All services automatically handle errors through BaseApiService, providing:
- Automatic retry on transient failures
- Comprehensive error logging
- Graceful fallback to default data
- User-friendly error messages

## Migration Notes

### What Changed:
1. **BookingService**: Streamlined to focus on booking-specific operations
2. **New Services**: Created dedicated services for each API domain
3. **BaseApiService**: Added common functionality for all HTTP operations
4. **Type Safety**: Improved type definitions and interfaces
5. **Error Handling**: Centralized and enhanced error management

### What Stayed the Same:
1. **Component Interfaces**: Existing component methods still work
2. **API Endpoints**: No changes to backend API contracts
3. **Data Models**: All existing model classes preserved
4. **Functionality**: All existing features maintained

## Best Practices

### 1. **Service Injection**
- Only inject services you actually need in components
- Use specific services rather than the generic BookingService when possible

### 2. **Error Handling**
- Services provide fallback data automatically
- Components should handle both success and error cases
- Use loading states while API calls are in progress

### 3. **Data Flow**
- Use services for all API communications
- Avoid direct HTTP calls in components
- Leverage service methods for data transformation

### 4. **Testing**
- Mock individual services in unit tests
- Test service methods independently
- Use provided fallback data for offline testing

This architecture provides a solid foundation for future growth while maintaining clean, maintainable, and testable code.