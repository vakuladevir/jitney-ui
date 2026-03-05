import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { VTypeMasterVO } from '../model/vTypeMasterVO.model';

@Injectable({
  providedIn: 'root'
})
export class VTypeMasterService extends BaseApiService {

  /**
   * Get all vehicle type master records from the backend API
   * Maps to: http://localhost:5001/jitneyService/api/vtype-master/getAll
   */
  getAllVTypeMasters(): Observable<VTypeMasterVO[]> {
    // No client-side fallback — let errors propagate so callers can handle them appropriately
    return this.get<VTypeMasterVO[]>('/vtype-master/getAll');
  }

  /**
   * Get vehicle type master by ID
   */
  getVTypeMasterById(vTypeId: number): Observable<VTypeMasterVO> {
    return this.get<VTypeMasterVO>(`/vtype-master/${vTypeId}`);
  }

  /**
   * Get vehicle type master by code
   */
  getVTypeMasterByCode(vTypeCode: string): Observable<VTypeMasterVO> {
    return this.get<VTypeMasterVO>(`/vtype-master/code/${vTypeCode}`);
  }

  /**
   * Get active vehicle types only
   */
  getActiveVTypes(): Observable<VTypeMasterVO[]> {
    return this.get<VTypeMasterVO[]>('/vtype-master/active');
  }

  /**
   * Get vehicle types by category
   */
  getVTypesByCategory(category: string): Observable<VTypeMasterVO[]> {
    return this.get<VTypeMasterVO[]>(`/vtype-master/category/${category}`);
  }

  /**
   * Get vehicle types by fuel type
   */
  getVTypesByFuelType(fuelType: string): Observable<VTypeMasterVO[]> {
    return this.get<VTypeMasterVO[]>(`/vtype-master/fuel/${fuelType}`);
  }

  /**
   * Get vehicle types by seating capacity range
   */
  getVTypesByCapacityRange(minCapacity: number, maxCapacity: number): Observable<VTypeMasterVO[]> {
    return this.get<VTypeMasterVO[]>(`/vtype-master/capacity/${minCapacity}/${maxCapacity}`);
  }

  /**
   * Get vehicle types by manufacturer
   */
  getVTypesByManufacturer(manufacturer: string): Observable<VTypeMasterVO[]> {
    return this.get<VTypeMasterVO[]>(`/vtype-master/manufacturer/${manufacturer}`);
  }


}