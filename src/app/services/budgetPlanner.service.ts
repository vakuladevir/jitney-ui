import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { BudgetPlannerVO } from '../model/budgetPlannerVO.model';
@Injectable({
  providedIn: 'root'
})
export class BudgetPlannerService extends BaseApiService {

  /**
   * Get all budget planner records from the backend API
   */
  getAllBudgetPlanners(): Observable<BudgetPlannerVO[]> {
    return this.get<BudgetPlannerVO[]>('/budget-planner/getAll');
  }

}