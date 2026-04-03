import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LoanService {
  private apiUrl = 'http://localhost:8000/api';

  constructor(private http: HttpClient) { }

  verifyPan(pan: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/verify-pan/`, { pan });
  }

  verifyAadhaar(aadhaar: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/verify-aadhaar/`, { aadhaar });
  }

  checkCibil(pan: string, loan_amount: number, monthly_income: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/check-cibil/`, { pan, loan_amount, monthly_income });
  }

  applyLoan(applicationData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/apply-loan/`, applicationData);
  }
}
