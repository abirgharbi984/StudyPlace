import { Component, signal, HostListener, ElementRef } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

interface Notif {
  id: number;
  title: string;
  desc: string; time: string; read: boolean;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './navbar.component.html',
  styleUrl:    './navbar.component.css'
})
export class NavbarComponent {
  panelOpen = signal(false);

  notifs = signal<Notif[]>([
    { id:1, title:'Réservation confirmée', desc:'Zone Silence B4 — Aujourd\'hui 14h–17h', time:'Il y a 5 min',  read:false},
    { id:2, title:'Rappel de session', desc:'Votre session commence dans 15 min.', time:'Il y a 20 min', read:false},
    { id:3, title:'Streak en danger !', desc:'Réservez aujourd\'hui pour garder votre streak.', time:'Il y a 1h', read:false },
    { id:4, title:'Suggestion IA', desc:'Place B4 disponible demain matin.', time:'Il y a 3h', read:true},
    { id:5, title:'Maintenance prévue', desc:'Zone Groupe fermée vendredi 09h–12h.', time:'Hier', read:true},
  ]);

  get unread() { return this.notifs().filter(n => !n.read).length; }

  constructor(private el: ElementRef) {}

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent) {
    if (!this.el.nativeElement.contains(e.target)) this.panelOpen.set(false);
  }

  toggle(e: MouseEvent){ 
    e.stopPropagation(); this.panelOpen.update(v => !v); 
  }
  markRead(id: number){ 
    this.notifs.update(l => l.map(n => n.id===id ? {...n,read:true} : n)); }
    
  markAll() { 
    this.notifs.update(l => l.map(n => ({...n,read:true}))); 
  }
  dismiss(id:number, e:MouseEvent) { 
    e.stopPropagation(); this.notifs.update(l => l.filter(n => n.id!==id)); }
}