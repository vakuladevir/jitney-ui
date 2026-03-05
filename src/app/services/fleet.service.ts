import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';

import { FleetMaintenanceVO } from '../model/fleetMaintenanceVO.model';

@Injectable({
  providedIn: 'root'
})
export class FleetService extends BaseApiService {

  /**
   * Get all fleet maintenance records from the backend API
   */
  getAllFleetMaintenance(): Observable<FleetMaintenanceVO[]> {
    return this.get<FleetMaintenanceVO[]>('/fleet-maintenance/getAll');
  }

}