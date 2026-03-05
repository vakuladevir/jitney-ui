import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { TripSeaterVO } from '../model/tripSeaterVO.model';


@Injectable({
  providedIn: 'root'
})
export class TripSeaterService extends BaseApiService {

  /**
   * Get all trip seater records from the backend API
   */
  getAllTripSeaters(): Observable<TripSeaterVO[]> {
    return this.get<TripSeaterVO[]>('/trip-seater/getAll');
  }

}