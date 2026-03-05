import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { BaseApiService } from './base-api.service';

import { VehicleDetailsVO } from '../model/vehicleDetailsVO.model';

// Re-export the model for backward compatibility
export { VehicleDetailsVO } from '../model/vehicleDetailsVO.model';

@Injectable({
  providedIn: 'root'
})
export class VehicleService extends BaseApiService {

  /**
   * Get all vehicle details from the backend API
   */
  getAllVehicleDetails(): Observable<VehicleDetailsVO[]> {
    return this.get<VehicleDetailsVO[]>('/vehicle-details/getAll').pipe(
      catchError((error: any) => {
        console.warn('⚠️ Vehicle API failed, using fallback data:', error);
        // Fallback: return empty array or mock data
        return of([] as VehicleDetailsVO[]);
      })
    );
  }

}