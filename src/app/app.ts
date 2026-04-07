import { Component, inject, ViewChild, ElementRef, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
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
    MatSelectModule,
    FormsModule
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class App implements OnDestroy {
  private fb = inject(FormBuilder);
  private loanService = inject(LoanService);
  private cdr = inject(ChangeDetectorRef);

  // Pre-Check State
  preCheckForm: FormGroup;
  showPreCheck = true;
  preCheckResult: number | null = null;
  isCalculating = false;
  
  cities = [
    { name: 'Mumbai', tier: 1 },
    { name: 'Delhi', tier: 1 },
    { name: 'Bangalore', tier: 1 },
    { name: 'Chennai', tier: 1 },
    { name: 'Hyderabad', tier: 1 },
    { name: 'Kolkata', tier: 1 },
    { name: 'Pune', tier: 2 },
    { name: 'Ahmedabad', tier: 2 },
    { name: 'Other', tier: 2 }
  ];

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
  
  // OCR State
  isOcrLoading = false;
  selectedPanFile: File | null = null;
  selectedAadhaarFile: File | null = null;

  // MFA State
  otpSent = false;
  otpVerified = false;
  otpLoading = false;
  maskedPhone = '';
  otpCode = '';
  today: Date = new Date();

  @ViewChild('stepper') stepper!: MatStepper;
  @ViewChild('vkycVideo') vkycVideo!: ElementRef<HTMLVideoElement>;

  private cameraStream: MediaStream | null = null;

  constructor() {
    this.preCheckForm = this.fb.group({
      monthly_income: ['', [Validators.required, Validators.min(10000)]],
      age: ['', [Validators.required, Validators.min(18), Validators.max(65)]],
      city: ['', Validators.required]
    });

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

  calculateEligibility() {
    if (this.preCheckForm.invalid) return;

    this.isCalculating = true;
    this.preCheckResult = null;
    this.cdr.detectChanges();

    // Simulating API Latency for "Wow Factor" effect
    setTimeout(() => {
      const { monthly_income, age, city } = this.preCheckForm.value;
      
      // Eligibility Algorithm: Base 10x Monthly Income
      let limit = monthly_income * 10;

      // Age Boost: Users 25-45 are "Prime Earning" years
      if (age >= 25 && age <= 45) {
        limit *= 1.25;
      } else if (age > 55) {
        limit *= 0.8;
      }

      // City Multiplier: Tier 1 gets 10% boost
      const selectedCity = this.cities.find(c => c.name === city);
      if (selectedCity?.tier === 1) {
        limit *= 1.1;
      }

      this.preCheckResult = Math.floor(limit);
      this.isCalculating = false;
      this.cdr.detectChanges();
    }, 1500);
  }

  startFullApplication() {
    this.showPreCheck = false;
    
    // Auto-fill Income Profile with value from Pre-Check
    this.incomeForm.patchValue({
      monthly_salary: this.preCheckForm.value.monthly_income
    });
    
    this.cdr.detectChanges();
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

  // OCR Logic
  onFileSelected(event: any, type: 'pan' | 'aadhaar') {
    const file = event.target.files[0];
    if (file) {
      if (type === 'pan') this.selectedPanFile = file;
      else this.selectedAadhaarFile = file;
    }
  }

  triggerOCR(type: 'pan' | 'aadhaar') {
    const file = type === 'pan' ? this.selectedPanFile : this.selectedAadhaarFile;
    if (!file) {
      alert(`Please select a ${type.toUpperCase()} image first.`);
      return;
    }

    this.isOcrLoading = true;
    this.cdr.detectChanges();

    this.loanService.performOCR(file, type).subscribe({
      next: (res) => {
        if (type === 'pan') {
          this.panForm.patchValue({
            pan: res.pan,
            full_name: res.full_name,
            dob: res.dob
          });
        } else {
          this.aadhaarForm.patchValue({
            aadhaar: res.aadhaar,
            address: res.address,
            pincode: res.pincode
          });
        }
        this.isOcrLoading = false;
        alert(res.message);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isOcrLoading = false;
        alert("OCR Failed: " + (err.error?.error || "Connection error"));
        this.cdr.detectChanges();
      }
    });
  }

  // MFA Logic
  requestOTP() {
    if (this.panForm.invalid || this.otpLoading) return;
    
    this.otpLoading = true;
    this.loanService.sendOTP(this.panForm.value.pan).subscribe({
      next: (res) => {
        this.otpSent = true;
        this.maskedPhone = res.phone;
        this.otpLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.otpLoading = false;
        alert(err.error?.error || "MFA Error: Check if PAN exists in Registry.");
        this.cdr.detectChanges();
      }
    });
  }

  confirmOTP() {
    if (!this.otpCode || this.otpLoading) return;

    this.otpLoading = true;
    const phoneLast4 = this.maskedPhone.slice(-4);
    this.loanService.verifyOTP(phoneLast4, this.otpCode).subscribe({
      next: (res) => {
        this.otpVerified = true;
        this.otpLoading = false;
        alert(res.message);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.otpLoading = false;
        alert(err.error?.error || "Invalid OTP");
        this.cdr.detectChanges();
      }
    });
  }

  // Phase 4: E-Sign / Agreement
  downloadAgreement() {
    if (!this.applicationResult?.loan_id) {
       // If loan not submitted yet, we can't download. 
       // But user needs to sign BEFORE submission in Step 6.
       // So we might need a "Preview Agreement" or just use a dummy ID for now.
       alert("Please submit the application first to generate the final agreement.");
       return;
    }
    const url = `http://localhost:8000/api/agreement/download/${this.applicationResult.loan_id}/`;
    window.open(url, '_blank');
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
          this.loanService.faceMatch().subscribe({
            next: (res) => {
              this.stopCamera();
              this.vkycMessage = `${res.message} (Score: ${res.match_score * 100}%) ✅`;
              this.vkycStatus = 'completed';
              this.cdr.detectChanges();
            },
            error: (err) => {
              this.stopCamera();
              this.vkycMessage = "Face Matching Failed ❌";
              this.vkycStatus = 'pending';
              this.cdr.detectChanges();
            }
          });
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
