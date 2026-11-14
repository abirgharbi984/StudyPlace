import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Place, PlaceForm, Salle, StatutPlace } from '../../../models/place.model';
import { PlaceService } from '../../../core/services/place.service';

type ModalMode = 'create' | 'edit' | null;

@Component({
  selector: 'app-admin-places',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './places.component.html',
  styleUrls: ['./places.component.css'],
})
export class PlacesComponent implements OnInit {

  places: Place[]  = [];
  salles:  Salle[] = [];
  isLoading = true;
  errorMsg: string | null = null;
  toastMessage: string | null = null;

  searchQuery  = '';
  filterStatut: 'TOUS' | StatutPlace = 'TOUS';
  filterSalle:  number | 'tous' = 'tous';

  modalMode: ModalMode = null;
  editingId: number | null = null;
  confirmDeleteId: number | null = null;
  formError: string | null = null;
  isSubmitting = false;

  equipList = ['fenetre', 'prise'];
  selectedEquip: string[] = [];

  form: PlaceForm = {
    numero: '', salle_id: null, statut: 'LIBRE',
    equipements: '', positionX: 0, positionY: 0
  };

  get total(){ return this.places.length; }
  get totalLibre(){ return this.places.filter(p => p.statut === 'LIBRE').length; }
  get totalOccupee() { return this.places.filter(p => p.statut === 'OCCUPEE').length; }
  get totalHors(){ return this.places.filter(p => p.statut === 'HORS_SERVICE').length; }

  get filteredPlaces(): Place[] {
    return this.places.filter(p => {
      const matchSearch = !this.searchQuery ||
        `${p.numero} ${p.salle_nom ?? ''} ${p.equipements}`.toLowerCase()
          .includes(this.searchQuery.toLowerCase());
      const matchStatut = this.filterStatut === 'TOUS' || p.statut === this.filterStatut;
      const matchSalle  = this.filterSalle  === 'tous' || p.salle_id === +this.filterSalle;
      return matchSearch && matchStatut && matchSalle;
    });
  }

  equipToArray(eq: string): string[] {
    return eq ? eq.split(',').map(e => e.trim()).filter(Boolean) : [];
  }
  hasEquip(place: Place, eq: string): boolean {
    return this.equipToArray(place.equipements).includes(eq);
  }
  toggleEquip(eq: string): void {
    const idx = this.selectedEquip.indexOf(eq);
    if (idx >= 0) this.selectedEquip.splice(idx, 1);
    else this.selectedEquip.push(eq);
    this.form.equipements = this.selectedEquip.join(',');
  }
  equipLabel(eq: string): string {
    const labels: Record<string, string> = {
      fenetre: 'Fenêtre', prise: 'Prise'};
    return labels[eq] ?? eq;
  }

  constructor(
    private placeService: PlaceService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.errorMsg = null;
    forkJoin({
      salles: this.placeService.getSalles(),
      places: this.placeService.getAll()
    }).subscribe({
      next: ({ salles, places }) => {
        this.salles= salles;
        this.places= places;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMsg  = err?.message ?? 'Impossible de charger les données.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  salleNom(id: number): string {
    return this.salles.find(s => s.id === id)?.nom ?? `Salle #${id}`;
  }

  openCreate(): void {
    this.form = {
      numero: '', salle_id: this.salles[0]?.id ?? null,
      statut: 'LIBRE', equipements: '', positionX: 0, positionY: 0
    };
    this.selectedEquip = [];
    this.formError= null;
    this.isSubmitting  = false;
    this.modalMode= 'create';
    this.editingId= null;
  }

  openEdit(place: Place): void {
    this.form = {
      numero: place.numero,
      salle_id:place.salle_id,
      statut:place.statut,
      equipements: place.equipements,
      positionX:place.positionX ?? 0,
      positionY:place.positionY ?? 0
    };
    this.selectedEquip = this.equipToArray(place.equipements);
    this.formError= null;
    this.isSubmitting  = false;
    this.modalMode= 'edit';
    this.editingId= place.id;
  }

  closeModal(): void {
    if (this.isSubmitting) return;
    this.modalMode = null;
    this.editingId = null;
  }

  validate(): boolean {
    if (!this.form.numero.trim()) {
      this.formError = 'Le numéro de place est obligatoire.'; return false;
    }
    if (!this.form.salle_id) {
      this.formError = 'Veuillez sélectionner une salle.'; return false;
    }
    return true;
  }

  submitForm(): void {
    if (!this.validate() || this.isSubmitting) return;
    this.formError    = null;
    this.isSubmitting = true;

    if (this.modalMode === 'create') {
      this.placeService.create(this.form).subscribe({
        next: (p) => {
          this.places = [...this.places, p]; 
          this.isSubmitting = false;
          this.closeModal();
          this.cdr.detectChanges();
          this.showToast(`Place ${p.numero} créée dans ${p.salle_nom ?? ''}`);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.formError = err?.message ?? 'Erreur lors de la création.';
          this.cdr.detectChanges();
        }
      });

    } else if (this.modalMode === 'edit' && this.editingId) {
      this.placeService.update(this.editingId, this.form).subscribe({
        next: (updated) => {
          this.places = this.places.map(p => p.id === updated.id ? updated : p);
          this.isSubmitting = false;
          this.closeModal();
          this.cdr.detectChanges();
          this.showToast(`Place ${updated.numero} modifiée`);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.formError = err?.message ?? 'Erreur lors de la modification.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  changeStatut(place: Place, statut: StatutPlace): void {
    this.placeService.updateStatut(place.id, statut).subscribe({
      next: () => {
        this.places = this.places.map(p =>
          p.id === place.id ? { ...p, statut } : p
        );
        this.cdr.detectChanges();
        const labels: Record<string, string> = {
          LIBRE: 'Libre', OCCUPEE: 'Occupée', HORS_SERVICE: 'Hors service'
        };
        this.showToast(`Place ${place.numero} → ${labels[statut]}`);
      },
      error: () => this.showToast('Erreur lors du changement de statut')
    });
  }

  askDelete(id: number): void { this.confirmDeleteId = id; }
  cancelDelete(): void { this.confirmDeleteId = null; }

  confirmDelete(): void {
    if (!this.confirmDeleteId) return;
    const id    = this.confirmDeleteId;
    const place = this.places.find(p => p.id === id);
    this.placeService.delete(id).subscribe({
      next: () => {
        this.places = this.places.filter(p => p.id !== id);
        this.confirmDeleteId = null;
        this.cdr.detectChanges();
        this.showToast(`Place ${place?.numero} supprimée`);
      },
      error: (err) => {
        this.confirmDeleteId = null;
        this.showToast((err?.message ?? 'Impossible de supprimer.'));
      }
    });
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.toastMessage = null;
      this.cdr.detectChanges();
    }, 3500);
  }
}