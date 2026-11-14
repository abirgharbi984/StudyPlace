import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css']
})
export class ContactComponent {
  contactForm: FormGroup;
  submitted = false;
  isSubmitting = false;
  submitSuccess = false;

  contactInfo = {
    email: 'contact@studyplace.fr',
    phone: '+33 1 23 45 67 89',
    address: 'Radès, Ben Arous Governorate',
    hours: 'Lun-Ven: 8h-18h / Sam: 9h-14h'
  };

  faqItems = [
    {
      question: 'Comment réserver une place ?',
      answer: 'Utilisez notre plan interactif pour sélectionner une place disponible et choisissez votre créneau horaire.',
      isOpen: false
    },
    {
      question: 'Puis-je annuler une réservation ?',
      answer: 'Oui, vous pouvez annuler jusqu\'à 2h avant le début de votre créneau sans frais.',
      isOpen: false
    },
    {
      question: 'Les places sont-elles numérotées ?',
      answer: 'Oui, chaque place possède un identifiant unique (ex: B-04) pour faciliter le repérage.',
      isOpen: false
    }
  ];

  constructor(private fb: FormBuilder) {
    this.contactForm = this.fb.group({
      name: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50)
      ]],
      email: ['', [
        Validators.required,
        Validators.email,
        Validators.pattern('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$')
      ]],
      subject: ['', [
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(100)
      ]],
      message: ['', [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(1000)
      ]]
    });
  }

  get f() {
    return this.contactForm.controls;
  }

  getErrorMessage(controlName: string): string {
    const control = this.contactForm.get(controlName);
    if (!control || !control.errors || !control.touched) return '';

    const errors = control.errors;

    if (errors['required']) return 'Ce champ est requis';
    if (errors['email']) return 'Email invalide';
    if (errors['pattern'] && controlName === 'email') return 'Format d\'email incorrect';
    if (errors['minlength']) {
      return `Minimum ${errors['minlength'].requiredLength} caractères`;
    }
    if (errors['maxlength']) {
      return `Maximum ${errors['maxlength'].requiredLength} caractères`;
    }
    return 'Champ invalide';
  }

  isFieldInvalid(controlName: string): boolean {
    const control = this.contactForm.get(controlName);
    return !!(control && control.invalid && (control.touched || this.submitted));
  }

  isFieldValid(controlName: string): boolean {
    const control = this.contactForm.get(controlName);
    return !!(control && control.valid && control.touched);
  }

  toggleFaq(index: number): void {
    this.faqItems[index].isOpen = !this.faqItems[index].isOpen;
  }

  async onSubmit(): Promise<void> {
    this.submitted = true;

    if (this.contactForm.invalid) {
      // Scroll to first error
      const firstError = document.querySelector('.field-error');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    this.isSubmitting = true;

    try {
      // Simuler un appel API
      await this.simulateApiCall(this.contactForm.value);
      
      this.submitSuccess = true;
      this.contactForm.reset();
      this.submitted = false;

      // Reset success message after 5 seconds
      setTimeout(() => {
        this.submitSuccess = false;
      }, 5000);

    } catch (error) {
      console.error('Erreur lors de l\'envoi:', error);
    } finally {
      this.isSubmitting = false;
    }
  }

  private simulateApiCall(data: ContactFormData): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('Formulaire envoyé:', data);
        resolve();
      }, 1500);
    });
  }

  resetForm(): void {
    this.contactForm.reset();
    this.submitted = false;
    this.submitSuccess = false;
  }
}