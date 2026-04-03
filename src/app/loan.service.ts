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

  getAdminStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/stats/`);
  }

  getAdminApplications(status?: string): Observable<any> {
    const url = status ? `${this.apiUrl}/admin/applications/?status=${status}` : `${this.apiUrl}/admin/applications/`;
    return this.http.get(url);
  }

  updateLoanStatus(loanId: number, status: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/action/${loanId}/`, { status });
  }

  performOCR(file: File, docType: string): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('doc_type', docType);
    return this.http.post(`${this.apiUrl}/ocr/`, formData);
  }

  sendOTP(pan: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/mfa/send-otp/`, { pan });
  }

  verifyOTP(phoneLast4: string, otp: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/mfa/verify-otp/`, { phone_last_4: phoneLast4, otp });
  }

  faceMatch(): Observable<any> {
    return this.http.post(`${this.apiUrl}/face-match/`, {});
  }

  disburseLoan(loanId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/disburse/${loanId}/`, {});
  }
}
