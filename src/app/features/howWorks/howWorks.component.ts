import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Step {
  n: string;
  title: string;
  desc: string;
  detail: string;
}

interface Faq {
  q: string;
  a: string;
  open: boolean;
}

@Component({
  selector: 'app-howWorks',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './howWork.component.html',
  styleUrl: './howWorks.component.css'
})
export class HowWorksComponent {

  activeStep = signal(0);

  steps: Step[] = [
    {
      n: '01', title: 'Créez votre compte',
      desc: 'Inscription en 2 minutes avec votre email universitaire.',
      detail: 'Utilisez votre adresse email universitaire (.univ.fr, .edu) . Votre profil est configuré automatiquement.'
    },
    {
      n: '02',title: 'Choisissez votre place',
      desc: 'Naviguez sur le plan interactif et réservez la place idéale en temps réel.',
      detail: 'Le plan 3D vous montre en temps réel les places disponibles (vert), occupées (rouge) et réservées (orange). Filtrez par zone (Silence, Calme, Groupe), équipement (prise, fenêtre).'
    },
    {
      n: '03',  title: 'Entrez en mode Focus',
      desc: 'Timer Pomodoro, sons ambiants et citation motivante pour une session productive.',
      detail: 'Le mode Focus intègre un timer Pomodoro configurable (25 min travail / 5 min pause), 8 ambiances sonores (café, bibliothèque, pluie, forêt...) et une citation inspirante générée à chaque session.'
    },
    
  ];

  features = [
    { title: 'Réservation instantanée', desc: 'Moins de 30 secondes pour réserver une place' },
    { title: 'Application mobile', desc: 'Disponible sur iOS et Android' },
    { title: 'Notifications intelligentes', desc: 'Rappels 15 min avant votre créneau' },
    { title: 'Annulation flexible', desc: 'Annulez jusqu\'à 30 min avant' },
    { title: 'Réservation récurrente', desc: 'Bloquez votre place chaque semaine' },
    { title: 'Mode groupe', desc: 'Réservez plusieurs places ensemble' },
  ];

  faqs: Faq[] = [
    { q: 'Comment accéder à StudyPlace ?', a: 'Inscrivez-vous gratuitement avec votre email universitaire. Si votre université a déployé StudyPlace, vous pouvez également utiliser le SSO de votre établissement.', open: false },
    { q: 'Combien de temps à l\'avance puis-je réserver ?', a: 'Vous pouvez réserver une place jusqu\'à 7 jours à l\'avance. Pour le jour même, des places de dernière minute sont disponibles jusqu\'à 15 minutes avant le début du créneau.', open: false },
    { q: 'Que se passe-t-il si je ne viens pas ?', a: 'Si vous n\'annulez pas et ne vous présentez pas, une absence est comptabilisée. Au bout de 3 absences non justifiées par mois, votre capacité de réservation est temporairement réduite.', open: false },
    { q: 'Les recommandations IA sont-elles vraiment personnalisées ?', a: 'Oui ! L\'IA analyse votre historique de sessions (horaires, durées, préférences de zones) pour suggérer les places les plus adaptées à vos habitudes. Plus vous utilisez StudyPlace, plus les recommandations sont précises.', open: false },
    { q: 'StudyPlace est-il gratuit ?', a: 'L\'accès de base est entièrement gratuit pour les étudiants dont l\'université est partenaire. Une formule Premium est disponible pour les fonctionnalités avancées (réservations récurrentes, statistiques détaillées, accès prioritaire).', open: false },
  ];

  setStep(index: number): void {
    this.activeStep.set(index);
  }

  toggleFaq(faq: Faq): void {
    faq.open = !faq.open;
  }
}