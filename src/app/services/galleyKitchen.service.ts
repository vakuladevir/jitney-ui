import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { GalleyKitchenVO } from '../model/galleyKitchenVO.model';

@Injectable({
  providedIn: 'root'
})
export class GalleyKitchenService extends BaseApiService {

  /**
   * Get all galley kitchen items from the backend API
   */
  getAllGalleyKitchenItems(): Observable<GalleyKitchenVO[]> {
    return this.get<GalleyKitchenVO[]>('/galley-kitchen/getAll');
  }

}