import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';

import { DriverInfoVO } from '../model/driverInfoVO.model';

@Injectable({
  providedIn: 'root'
})
export class DriverInfoService extends BaseApiService {

  /**
   * Get all driver info records from the backend API
   */
  getAllDriverInfo(): Observable<DriverInfoVO[]> {
    return this.get<DriverInfoVO[]>('/driver-info/getAll');
  }

}