import { Component, inject, ViewChild, ElementRef, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatStepperModule, MatStepper } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { LoanService } from './loan.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    MatStepperModule, 
    MatFormFieldModule, 
    MatInputModule, 
    MatButtonModule,
    MatIconModule,
    MatSelectModule
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class App implements OnDestroy {
  private fb = inject(FormBuilder);
  private loanService = inject(LoanService);
  private cdr = inject(ChangeDetectorRef);

  panForm: FormGroup;
  aadhaarForm: FormGroup;
  loanForm: FormGroup;
  vkycForm: FormGroup;
  bankForm: FormGroup;
  incomeForm: FormGroup;
  termsForm: FormGroup;
  
  vkycStatus: 'pending' | 'verifying' | 'completed' = 'pending';
  vkycMessage: string = 'Securely connect to a Video KYC Agent for Live Verification.';

  cibilResult: any = null;
  cibilLoading = false;

  applicationResult: any = null;
  loading = false;

  @ViewChild('stepper') stepper!: MatStepper;
  @ViewChild('vkycVideo') vkycVideo!: ElementRef<HTMLVideoElement>;

  private cameraStream: MediaStream | null = null;

  constructor() {
    this.panForm = this.fb.group({
      pan: ['', [Validators.required, Validators.pattern('[A-Z]{5}[0-9]{4}[A-Z]{1}')]],
      full_name: [''],
      dob: [''],
      phone: ['']
    });

    this.aadhaarForm = this.fb.group({
      aadhaar: ['', [Validators.required, Validators.pattern('[0-9]{12}')]],
      address: [''],
      pincode: ['']
    });

    this.loanForm = this.fb.group({
      amount: ['', [Validators.required, Validators.min(1000)]],
      tenure: ['', [Validators.required, Validators.min(6)]],
      purpose: ['', Validators.required]
    });

    this.bankForm = this.fb.group({
      account_no: ['', Validators.required],
      ifsc: ['', [Validators.required, Validators.pattern('^[A-Z]{4}0[A-Z0-9]{6}$')]]
    });

    this.vkycForm = this.fb.group({
      consent: [false, Validators.requiredTrue]
    });

    this.incomeForm = this.fb.group({
      monthly_salary: ['', [Validators.required, Validators.min(1)]],
      employment_type: ['', Validators.required],
      employer_name: ['', Validators.required]
    });

    this.termsForm = this.fb.group({
      agreement: [false, Validators.requiredTrue]
    });
  }

  verifyPan() {
    if (this.panForm.valid) {
      this.loading = true;
      this.loanService.verifyPan(this.panForm.value.pan).subscribe({
        next: (res) => {
          this.panForm.patchValue(res);
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          alert(err.error?.error || "PAN Setup Error: Add this PAN to Django Admin.");
          this.panForm.get('pan')?.setErrors({ 'notFound': true });
          this.cdr.detectChanges();
        }
      });
    }
  }

  verifyAadhaar() {
    if (this.aadhaarForm.valid) {
      this.loading = true;
      this.loanService.verifyAadhaar(this.aadhaarForm.value.aadhaar).subscribe({
        next: (res) => {
          this.aadhaarForm.patchValue(res);
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          alert(err.error?.error || "Aadhaar Setup Error: Add this Aadhaar to Django Admin.");
          this.aadhaarForm.get('aadhaar')?.setErrors({ 'notFound': true });
          this.cdr.detectChanges();
        }
      });
    }
  }

  onStepChange(event: any) {
    // Step index is 4 for CIBIL Check (0-indexed)
    if (event.selectedIndex === 4 && (!this.cibilResult || this.cibilResult.error)) {
      console.log('Automated CIBIL fetch triggered...');
      this.fetchCibilScore();
    }
  }

  fetchCibilScore() {
    if (this.cibilLoading) return;

    this.cibilLoading = true;
    this.cibilResult = null;
    this.cdr.detectChanges();

    const pan = this.panForm.value.pan;
    const loanAmount = this.loanForm.value.amount || 0;
    const monthlyIncome = this.incomeForm.value.monthly_salary || 0;

    console.log(`API Call to /check-cibil/ for PAN: ${pan}`);

    this.loanService.checkCibil(pan, loanAmount, monthlyIncome).subscribe({
      next: (res) => {
        console.log('CIBIL result received successfully');
        this.cibilResult = res;
        this.cibilLoading = false;

        // NEW: If ineligible, stop the process immediately and show rejection
        if (!res.eligible) {
          console.warn('User ineligible based on CIBIL. Terminating application.');
          this.applicationResult = {
            status: 'REJECTED',
            cibil: res.cibil_score,
            message: res.message
          };
        }

        this.cdr.detectChanges();
        // Fallback for Zoneless
        setTimeout(() => this.cdr.detectChanges(), 50);
      },
      error: (err) => {
        console.error('CIBIL Score Fetch Failed:', err);
        this.cibilLoading = false;
        this.cibilResult = { 
          error: true, 
          message: err.error?.error || 'Credit Bureau Simulator connection failed.' 
        };
        this.cdr.detectChanges();
      }
    });
  }


  async startVkyc() {
    if (this.vkycForm.invalid || this.vkycStatus === 'verifying') return;

    this.vkycStatus = 'verifying';
    this.vkycMessage = 'Requesting camera access...';
    this.cdr.detectChanges();

    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      
      // Small delay to ensure *ngIf renders the video element
      setTimeout(() => {
        if (this.vkycVideo?.nativeElement && this.cameraStream) {
          this.vkycVideo.nativeElement.srcObject = this.cameraStream;
          this.vkycVideo.nativeElement.play();
        }
        this.vkycMessage = 'Camera active — verifying your identity...';
        this.cdr.detectChanges();

        // Complete after 5 seconds
        setTimeout(() => {
          this.stopCamera();
          this.vkycMessage = 'Face Verified Successfully ✅';
          this.vkycStatus = 'completed';
          this.cdr.detectChanges();
        }, 5000);
      }, 300);

    } catch (err) {
      this.vkycStatus = 'pending';
      this.vkycMessage = 'Camera permission denied. Please allow camera access and try again.';
      alert('Camera access was denied. Please allow camera access in your browser settings.');
      this.cdr.detectChanges();
    }
  }

  stopCamera() {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }
  }

  submitApplication() {
    const fullData = {
      applicant: {
        ...this.panForm.value,
        ...this.aadhaarForm.value
      },
      income: this.incomeForm.value,
      loan: this.loanForm.value,
      bank: this.bankForm.value
    };

    this.loading = true;
    this.loanService.applyLoan(fullData).subscribe({
      next: (res) => {
        this.applicationResult = res;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        alert(err.error?.error || "Submission Error: Could not process your request. Please try again later.");
        this.cdr.detectChanges();
      }
    });
  }

  ngOnDestroy() {
    this.stopCamera();
  }
}
