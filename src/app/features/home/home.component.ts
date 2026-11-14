import { Component, OnInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';


interface Quote {
  text: string;
  author: string;
  category: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {

  /* ── Hero slideshow ── */
  heroImages = [
    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1400&q=80',
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=1400&q=80',
    'https://images.unsplash.com/photo-1568667256549-094345857637?w=1400&q=80'
  ];
  activeHeroIndex = 0;
  private heroInterval?: ReturnType<typeof setInterval>;

  /* ── Quotes ── */
  quotes: Quote[] = [
    { text: 'L\'éducation est l\'arme la plus puissante que vous puissiez utiliser pour changer le monde.', author: 'Nelson Mandela', category: 'Leadership' },
    { text: 'La connaissance est la seule chose que personne ne peut vous enlever.', author: 'B.B. King', category: 'Sagesse' },
    { text: 'Investir dans la connaissance rapporte le meilleur intérêt.', author: 'Benjamin Franklin', category: 'Succès' },
    { text: 'Celui qui ouvre une porte d\'école, ferme une prison.', author: 'Victor Hugo', category: 'Littérature' },
    { text: 'L\'apprentissage est un trésor qui suivra son propriétaire partout.', author: 'Proverbe chinois', category: 'Philosophie' },
  ];
  currentQuoteIndex = 0;

  get currentQuote(): Quote {
    return this.quotes[this.currentQuoteIndex];
  }

  features = [
    { title: 'Plan interactif',   desc: 'Visualisez et choisissez votre place en temps réel.' },
    { title: 'Analytics étude',    desc: 'Suivez vos heures, streaks et progrès.' },
    { title: 'Mode Focus',         desc: 'Pomodoro, sons ambiants et citation du jour.' },
  ];

  ngOnInit(): void {
    this.heroInterval = setInterval(() => {
      this.activeHeroIndex = (this.activeHeroIndex + 1) % this.heroImages.length;
    }, 5000);
  }

  ngOnDestroy(): void {
    clearInterval(this.heroInterval);
  }

  setHero(index: number): void {
    this.activeHeroIndex = index;
  }

  nextQuote(): void {
    this.currentQuoteIndex = (this.currentQuoteIndex + 1) % this.quotes.length;
  }

  
}