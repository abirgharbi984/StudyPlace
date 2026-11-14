import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service'; // ← ajout

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password        = control.get('password');
  const confirmPassword = control.get('confirmPassword');
  if (!password || !confirmPassword) return null;
  return password.value !== confirmPassword.value
    ? { passwordMismatch: true }
    : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule], // ← CommonModule ajouté
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {

  registerForm: FormGroup;
  showPassword = false;
  showConfirm  = false;
  isLoading    = false;
  errorMessage = '';
  successMessage = ''; // ← ajout

  steps = ['Compte', 'Profil', 'Préférences'];
  currentStep = 0;

  studyGoals = [
    { id: 'exams',    label: '📝 Préparation aux examens' },
    { id: 'thesis',   label: '🎓 Thèse / Mémoire' },
    { id: 'projects', label: '💻 Projets personnels' },
    { id: 'reading',  label: '📚 Lecture & recherche' },
  ];
  selectedGoals: Set<string> = new Set();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService // ← ajout
  ) {
    this.registerForm = this.fb.group({
      firstName:       ['', [Validators.required, Validators.minLength(2)]],
      lastName:        ['', [Validators.required, Validators.minLength(2)]],
      email:           ['', [Validators.required, Validators.email]],
      studentId:       ['', []],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
      terms:           [false, Validators.requiredTrue],
    }, { validators: passwordMatchValidator });
  }

  get firstName()       { return this.registerForm.get('firstName')!; }
  get lastName()        { return this.registerForm.get('lastName')!; }
  get email()           { return this.registerForm.get('email')!; }
  get password()        { return this.registerForm.get('password')!; }
  get confirmPassword() { return this.registerForm.get('confirmPassword')!; }
  get terms()           { return this.registerForm.get('terms')!; }

  get passwordMismatch(): boolean {
    return !!(this.registerForm.hasError('passwordMismatch') && this.confirmPassword.touched);
  }

  get passwordStrength(): number {
    const pw = this.password.value || '';
    let score = 0;
    if (pw.length >= 8)           score++;
    if (/[A-Z]/.test(pw))        score++;
    if (/[0-9]/.test(pw))        score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  }

  get strengthLabel(): string {
    const labels = ['', 'Faible', 'Moyen', 'Bon', 'Fort'];
    return labels[this.passwordStrength] ?? '';
  }

  get strengthColor(): string {
    const colors = ['', '#c84030', '#d4933a', '#7a9e7e', '#4a7a50'];
    return colors[this.passwordStrength] ?? '';
  }

  toggleGoal(id: string): void {
    this.selectedGoals.has(id)
      ? this.selectedGoals.delete(id)
      : this.selectedGoals.add(id);
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading    = true;
    this.errorMessage = '';

    const { firstName, lastName, email, password } = this.registerForm.value;

    // firstName → prenom, lastName → nom (correspond aux champs backend)
    this.authService.register(lastName, firstName, email, password).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/login']); // ← redirige vers login après inscription
      },
      error: (err) => {
        this.isLoading = false;
        if (err.status === 409) {
          this.errorMessage = 'Cet email est déjà utilisé.';
        } else {
          this.errorMessage = 'Une erreur est survenue. Veuillez réessayer.';
        }
      }
    });
  }
}