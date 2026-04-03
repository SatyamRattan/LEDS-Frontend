import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoanService } from '../loan.service';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule, 
    MatTableModule, 
    MatButtonModule, 
    MatIconModule, 
    MatChipsModule,
    RouterLink
  ],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {
  private loanService = inject(LoanService);
  
  stats: any = null;
  applications: any[] = [];
  loading = true;
  
  displayedColumns: string[] = ['id', 'applicant', 'amount', 'cibil', 'status', 'actions'];

  ngOnInit() {
    this.fetchData();
  }

  fetchData() {
    this.loading = true;
    this.loanService.getAdminStats().subscribe({
      next: (res) => {
        this.stats = res.metrics;
        this.fetchApplications();
      },
      error: (err) => {
        console.error('Error fetching stats', err);
        this.loading = false;
      }
    });
  }

  fetchApplications() {
    this.loanService.getAdminApplications().subscribe({
      next: (res) => {
        this.applications = res;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching applications', err);
        this.loading = false;
      }
    });
  }

  updateStatus(id: number, status: string) {
    this.loanService.updateLoanStatus(id, status).subscribe({
      next: () => {
        alert(`Loan #${id} marked as ${status}`);
        this.fetchData();
      },
      error: (err) => alert('Error updating status: ' + (err.error?.error || 'Unknown error'))
    });
  }

  disburseLoan(id: number) {
    if (!confirm('Are you sure you want to disburse funds for this loan?')) return;
    
    this.loanService.disburseLoan(id).subscribe({
      next: (res) => {
        alert(`Funds Disbursed! Transaction ID: ${res.transaction_id}`);
        this.fetchData();
      },
      error: (err) => alert('Disbursement Error: ' + (err.error?.error || 'Unknown error'))
    });
  }
}
