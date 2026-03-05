import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, retry } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export abstract class BaseApiService {
  protected apiBaseUrl = environment.apiBaseUrl;

  constructor(protected http: HttpClient) { }

  /**
   * Generic GET request with error handling
   */
  protected get<T>(endpoint: string, params?: any): Observable<T> {
    let httpParams = new HttpParams();
    
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key].toString());
        }
      });
    }

    return this.http.get<T>(`${this.apiBaseUrl}${endpoint}`, { params: httpParams })
      .pipe(
        retry(1), // Retry failed requests once
        catchError(this.handleError)
      );
  }

  /**
   * Generic POST request with error handling
   */
  protected post<T>(endpoint: string, body: any): Observable<T> {
    return this.http.post<T>(`${this.apiBaseUrl}${endpoint}`, body)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Generic PUT request with error handling
   */
  protected put<T>(endpoint: string, body: any): Observable<T> {
    return this.http.put<T>(`${this.apiBaseUrl}${endpoint}`, body)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Generic DELETE request with error handling
   */
  protected delete<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(`${this.apiBaseUrl}${endpoint}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  /**
   * Central error handling
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Client Error: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = `Server Error Code: ${error.status}\nMessage: ${error.message}`;
      
      // Log specific error details
      console.error('API Error Details:', {
        status: error.status,
        statusText: error.statusText,
        url: error.url,
        message: error.message,
        error: error.error
      });
    }
    
    console.error('API Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }

  /**
   * Check if backend is available
   */
  protected checkHealth(): Observable<any> {
    return this.http.get(`${this.apiBaseUrl}/health`)
      .pipe(
        catchError(() => {
          console.warn('Backend health check failed - using fallback data');
          return throwError(() => new Error('Backend unavailable'));
        })
      );
  }
}