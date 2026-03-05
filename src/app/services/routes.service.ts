import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { BaseApiService } from './base-api.service';
import { RoutesVO } from '../model/routesVO.model';

@Injectable({
  providedIn: 'root'
})
export class RoutesService extends BaseApiService {
  
  /**
   * Get all routes from the backend API
   */
  getAllRoutes(): Observable<RoutesVO[]> {
    return this.get<RoutesVO[]>('/routes/getAll');
  }

  /**
   * Get unique route locations for dropdowns
   */
  getUniqueRouteLocations(): Observable<RoutesVO[]> {
    return this.getAllRoutes().pipe(
      map(routes => {
        // Filter unique routes by routeLocation
        const uniqueRoutes = routes.filter((route, index, array) => 
          array.findIndex(r => r.routeLocation === route.routeLocation) === index
        );
        return uniqueRoutes.sort((a, b) => a.routeLocation.localeCompare(b.routeLocation));
      })
    );
  }

  /**
   * Get unique location names only (for simple dropdowns)
   */
  getUniqueLocationNames(): Observable<string[]> {
    return this.getAllRoutes().pipe(
      map(routes => {
        const locations = new Set<string>();
        routes.forEach(route => {
          locations.add(route.routeLocation);
        });
        return Array.from(locations).sort();
      })
    );
  }

  /**
   * Get routes by location name
   */
  getRoutesByLocation(locationName: string): Observable<RoutesVO[]> {
    return this.getAllRoutes().pipe(
      map(routes => routes.filter(route => route.routeLocation === locationName))
    );
  }

  /**
   * Get routes by state
   */
  getRoutesByState(state: string): Observable<RoutesVO[]> {
    return this.getAllRoutes().pipe(
      map(routes => routes.filter(route => route.routeState === state))
    );
  }

  /**
   * Search routes by partial location name
   */
  searchRoutes(searchTerm: string): Observable<RoutesVO[]> {
    return this.getAllRoutes().pipe(
      map(routes => {
        const lowerSearchTerm = searchTerm.toLowerCase();
        return routes.filter(route => 
          route.routeLocation.toLowerCase().includes(lowerSearchTerm) ||
          route.routeLocShort.toLowerCase().includes(lowerSearchTerm) ||
          route.routeLocCombined.toLowerCase().includes(lowerSearchTerm)
        );
      })
    );
  }

  /**
   * Get route by ID
   */
  getRouteById(routeId: number): Observable<RoutesVO | undefined> {
    return this.getAllRoutes().pipe(
      map(routes => routes.find(route => route.routeId === routeId))
    );
  }

  /**
   * Get fallback route data when backend is unavailable
   */
  getFallbackRoutes(): RoutesVO[] {
    return [
      {
        routeId: 1,
        routeLocation: 'Chennai',
        routeLocShort: 'CN',
        routeLocCombined: 'Chennai City',
        routeState: 'Tamil Nadu'
      },
      {
        routeId: 2,
        routeLocation: 'Pondicherry',
        routeLocShort: 'PDY',
        routeLocCombined: 'Pondicherry Union Territory',
        routeState: 'Puducherry'
      },
      {
        routeId: 3,
        routeLocation: 'Bangalore',
        routeLocShort: 'BLR',
        routeLocCombined: 'Bangalore City',
        routeState: 'Karnataka'
      },
      {
        routeId: 4,
        routeLocation: 'Coimbatore',
        routeLocShort: 'CBE',
        routeLocCombined: 'Coimbatore City',
        routeState: 'Tamil Nadu'
      },
      {
        routeId: 5,
        routeLocation: 'Madurai',
        routeLocShort: 'MDU',
        routeLocCombined: 'Madurai City',
        routeState: 'Tamil Nadu'
      }
    ];
  }
}