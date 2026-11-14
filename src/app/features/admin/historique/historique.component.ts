import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, HistoriqueReservation, HistoriqueAction, HistoriquePlace } from '../../../core/services/admin.service';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
@Component({
  selector: 'app-admin-historique',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historique.component.html',
  styleUrls: ['./historique.component.css'],
})
export class HistoriqueComponent implements OnInit {

  activeTab: 'reservations' | 'actions' | 'places' = 'reservations';
  searchQuery = '';
  filterStatut = 'tous';
  
places: HistoriquePlace[] = [];
filterStatutPlace = 'tous';

  reservations: HistoriqueReservation[] = [];
  actions:      HistoriqueAction[]      = [];
  isLoading = true;

  constructor(
    private adminService: AdminService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.adminService.getHistorique().subscribe({
      next: (data) => {
        this.reservations = data.reservations;
        this.actions      = data.actions;
        this.isLoading    = false;
        this.places         = data.places;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('❌ getHistorique:', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get filteredReservations(): HistoriqueReservation[] {
    return this.reservations.filter(r => {
      const matchSearch = !this.searchQuery ||
        `${r.etudiant} ${r.place} ${r.salle}`.toLowerCase()
          .includes(this.searchQuery.toLowerCase());
      const matchStatut = this.filterStatut === 'tous' || r.statut === this.filterStatut;
      return matchSearch && matchStatut;
    });
  }
  get filteredPlaces(): HistoriquePlace[] {
  return this.places.filter(p => {
    const matchSearch = !this.searchQuery ||
      `${p.numero} ${p.salle}`.toLowerCase().includes(this.searchQuery.toLowerCase());
    const matchStatut = this.filterStatutPlace === 'tous' || p.statut === this.filterStatutPlace;
    return matchSearch && matchStatut;
  });
}

statutPlaceLabel(s: string): string {
  const map: Record<string, string> = {
    LIBRE: 'Libre', OCCUPEE: 'Occupée', HORS_SERVICE: 'Hors service'
  };
  return map[s] ?? s;
}

equipToArray(eq: string): string[] {
  return eq ? eq.split(',').map(e => e.trim()).filter(Boolean) : [];
}

  get filteredActions(): HistoriqueAction[] {
    return this.actions.filter(a =>
      !this.searchQuery ||
      `${a.cible} ${a.email} ${a.detail}`.toLowerCase()
        .includes(this.searchQuery.toLowerCase())
    );
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  statutLabel(s: string): string {
    const map: Record<string, string> = {
      ACTIVE:   'Active', ANNULEE: 'Annulée',
      EXPIREE:  'Expirée', TERMINEE: 'Terminée'
    };
    return map[s] ?? s;
  }

  actionIcon(type: string): string {
    const icons: Record<string, string> = {
      register: '👤', block: '🔒', delete: '🗑️'
    };
    return icons[type] ?? '•';
  }


  

// dans la classe, ajouter cette méthode :
exportPdf(): void {
  const doc = new jsPDF();
  const now = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric'
  });

  // ── En-tête principal ─────────────────────────────────────────
  doc.setFontSize(22);
  doc.setTextColor(59, 42, 26);
  doc.text('StudyPlace — Historique complet', 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(150);
  doc.text(`Exporté le ${now}`, 14, 26);

  let currentY = 34;

  // ══ SECTION 1 : RÉSERVATIONS ══════════════════════════════════
  doc.setFontSize(14);
  doc.setTextColor(59, 42, 26);
  doc.text(`📅 Réservations (${this.reservations.length})`, 14, currentY);
  currentY += 4;

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Étudiant', 'Email', 'Place', 'Salle', 'Début', 'Fin', 'Statut', 'Check-in']],
    body: this.reservations.map(r => [
      r.id,
      r.etudiant,
      r.email,
      r.place  ?? '—',
      r.salle  ?? '—',
      this.formatDate(r.date_debut),
      this.formatDate(r.date_fin),
      this.statutLabel(r.statut),
      r.statut_checkin ?? '—',
    ]),
    styles:             { fontSize: 8, cellPadding: 3 },
    headStyles:         { fillColor: [59, 42, 26], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 246, 242] },
    didDrawPage: (data) => { currentY = data.cursor?.y ?? currentY; }
  });

  currentY = (doc as any).lastAutoTable.finalY + 14;

  // ══ SECTION 2 : ACTIONS ADMIN ═════════════════════════════════
  // nouvelle page si pas assez de place
  if (currentY > 240) { doc.addPage(); currentY = 20; }

  doc.setFontSize(14);
  doc.setTextColor(59, 42, 26);
  doc.text(`⚡ Actions admin (${this.actions.length})`, 14, currentY);
  currentY += 4;

  autoTable(doc, {
    startY: currentY,
    head: [['Type', 'Utilisateur', 'Email', 'Détail', 'Date']],
    body: this.actions.map(a => [
      a.type === 'register' ? 'Inscription'
        : a.type === 'block' ? 'Blocage'
        : 'Suppression',
      a.cible,
      a.email,
      a.detail,
      this.formatDate(a.date),
    ]),
    styles:             { fontSize: 8, cellPadding: 3 },
    headStyles:         { fillColor: [120, 80, 40], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 246, 242] },
  });

  currentY = (doc as any).lastAutoTable.finalY + 14;

  // ══ SECTION 3 : PLACES ════════════════════════════════════════
  if (currentY > 240) { doc.addPage(); currentY = 20; }

  doc.setFontSize(14);
  doc.setTextColor(59, 42, 26);
  doc.text(`🪑 Places (${this.places.length})`, 14, currentY);
  currentY += 4;

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Numéro', 'Salle', 'Étage', 'Équipements', 'Statut']],
    body: this.places.map(p => [
      p.id,
      p.numero,
      p.salle,
      `Étage ${p.etage}`,
      this.equipToArray(p.equipements).join(', ') || '—',
      this.statutPlaceLabel(p.statut),
    ]),
    styles:             { fontSize: 8, cellPadding: 3 },
    headStyles:         { fillColor: [40, 90, 60], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 246, 242] },
  });

  // ── Pied de page sur toutes les pages ─────────────────────────
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(180);
    doc.text(
      `Page ${i} / ${pageCount} — StudyPlace Admin`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  doc.save(`historique-complet-${Date.now()}.pdf`);
}
}