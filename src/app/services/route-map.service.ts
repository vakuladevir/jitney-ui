import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { BaseApiService } from './base-api.service';
import { RouteMapVO } from '../model/routeMapVO.model';

@Injectable({
  providedIn: 'root'
})
export class RouteMapService extends BaseApiService {
  
  /**
   * Get all route maps from fallback data (API call removed)
   */
  getAllRouteMaps(): Observable<RouteMapVO[]> {
    // Return fallback data directly instead of calling the API
    return new Observable(observer => {
      console.log('Using fallback route map data (API call removed)');
      observer.next(this.getFallbackRouteMaps());
      observer.complete();
    });
  }

  /**
   * Get routes between specific locations
   */
  getRoutesBetweenLocations(fromLocation: string, toLocation: string): Observable<RouteMapVO[]> {
    return this.getAllRouteMaps().pipe(
      map(routeMaps => 
        routeMaps.filter(route => 
          route.fromLocation === fromLocation && route.toLocation === toLocation
        )
      )
    );
  }

  /**
   * Get available destinations from a specific location
   */
  getDestinationsFromLocation(fromLocation: string): Observable<string[]> {
    return this.getAllRouteMaps().pipe(
      map(routeMaps => {
        const destinations = new Set<string>();
        routeMaps.forEach(route => {
          if (route.fromLocation === fromLocation) {
            destinations.add(route.toLocation);
          }
        });
        return Array.from(destinations).sort();
      })
    );
  }

  /**
   * Get available origins to a specific location
   */
  getOriginsToLocation(toLocation: string): Observable<string[]> {
    return this.getAllRouteMaps().pipe(
      map(routeMaps => {
        const origins = new Set<string>();
        routeMaps.forEach(route => {
          if (route.toLocation === toLocation) {
            origins.add(route.fromLocation);
          }
        });
        return Array.from(origins).sort();
      })
    );
  }

  /**
   * Get all unique locations (both from and to)
   */
  getAllUniqueLocations(): Observable<string[]> {
    return this.getAllRouteMaps().pipe(
      map(routeMaps => {
        const locations = new Set<string>();
        routeMaps.forEach(route => {
          if (route.fromLocation) locations.add(route.fromLocation);
          if (route.toLocation) locations.add(route.toLocation);
        });
        return Array.from(locations).sort();
      })
    );
  }

  /**
   * Get routes by distance range
   */
  getRoutesByDistanceRange(minKm: number, maxKm: number): Observable<RouteMapVO[]> {
    return this.getAllRouteMaps().pipe(
      map(routeMaps => 
        routeMaps.filter(route => 
          route.distanceKm && route.distanceKm >= minKm && route.distanceKm <= maxKm
        )
      )
    );
  }

  /**
   * Get the shortest route between two locations
   */
  getShortestRoute(fromLocation: string, toLocation: string): Observable<RouteMapVO | null> {
    return this.getRoutesBetweenLocations(fromLocation, toLocation).pipe(
      map(routes => {
        if (routes.length === 0) return null;
        
        return routes.reduce((shortest, current) => {
          const shortestDistance = shortest.distanceKm || Infinity;
          const currentDistance = current.distanceKm || Infinity;
          return currentDistance < shortestDistance ? current : shortest;
        });
      })
    );
  }

  /**
   * Check if route exists between two locations
   */
  routeExists(fromLocation: string, toLocation: string): Observable<boolean> {
    return this.getRoutesBetweenLocations(fromLocation, toLocation).pipe(
      map(routes => routes.length > 0)
    );
  }

  /**
   * Get popular routes (by frequency or other criteria)
   */
  getPopularRoutes(limit: number = 6): Observable<RouteMapVO[]> {
    return this.getAllRouteMaps().pipe(
      map(routeMaps => {
        // For now, just return the first 'limit' routes
        // Later this can be enhanced with actual popularity metrics
        return routeMaps.slice(0, limit);
      })
    );
  }

  /**
   * Search routes by location names
   */
  searchRoutes(searchTerm: string): Observable<RouteMapVO[]> {
    return this.getAllRouteMaps().pipe(
      map(routeMaps => {
        const lowerSearchTerm = searchTerm.toLowerCase();
        return routeMaps.filter(route => 
          route.fromLocation?.toLowerCase().includes(lowerSearchTerm) ||
          route.toLocation?.toLowerCase().includes(lowerSearchTerm)
        );
      })
    );
  }

  /**
   * Get fallback route map data when backend is unavailable
   */
  getFallbackRouteMaps(): RouteMapVO[] {
    return [
      {
        routeMapId: 1,
        fromLocation: 'New York',
        toLocation: 'Boston',
        viaLocation: 'Providence',
        distanceKm: 344,
        createdBy: 'system',
        creationDate: new Date()
      },
      {
        routeMapId: 2,
        fromLocation: 'Boston',
        toLocation: 'New York',
        viaLocation: 'Providence',
        distanceKm: 344,
        createdBy: 'system',
        creationDate: new Date()
      }
    ];
  }
}