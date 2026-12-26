// form-equipo.component.ts
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EquiposService, Equipo } from '../../../services/equipos.service';

@Component({
  selector: 'app-form-equipo',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './form-equipo.component.html',
  styleUrl: './form-equipo.component.css'
})
export class FormEquipoComponent implements OnInit {

  form: FormGroup;
  torneoId!: number;
  equipoId: number | null = null;
  esEdicion = false;

  cargando = signal(false);
  guardando = signal(false);
  errorMsg = signal('');
  mensaje = signal('');

  posiciones = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private equiposService: EquiposService
  ) {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      delegado: ['', [Validators.required, Validators.minLength(3)]],
      telefono: ['', [Validators.required, Validators.minLength(7)]],
      capitan: [''],
      color_principal: [''],
      color_secundario: [''],
      jugadores: this.fb.array([])
    });
  }

  ngOnInit(): void {
    this.torneoId = Number(this.route.snapshot.paramMap.get('torneoId') || this.route.snapshot.paramMap.get('id'));
    const eqId = this.route.snapshot.paramMap.get('equipoId');
    this.equipoId = eqId ? Number(eqId) : null;
    this.esEdicion = !!this.equipoId;

    if (this.esEdicion) {
      this.cargarEquipo();
    } else {
      // Empezar con 5 jugadores vacíos
      for (let i = 0; i < 5; i++) this.agregarJugador();
    }
  }

  get jugadores(): FormArray {
    return this.form.get('jugadores') as FormArray;
  }

  agregarJugador(jugador?: any): void {
    const g = this.fb.group({
      id: [jugador?.id || null],           
      nombre: [jugador?.nombre || '', Validators.required],
      dorsal: [jugador?.dorsal || ''],
      posicion: [jugador?.posicion || ''],
      es_capitan: [jugador?.es_capitan || false]
    });
    this.jugadores.push(g);
  }

  eliminarJugador(i: number): void {
    if (this.jugadores.length > 1) this.jugadores.removeAt(i);
  }

cargarEquipo(): void {
  this.cargando.set(true);
  this.equiposService.obtener(this.equipoId!).subscribe({
    next: (eq: any) => {
      // Datos del equipo
      this.form.patchValue({
        nombre: eq.nombre,
        delegado: eq.delegado,
        telefono: eq.telefono,
        capitan: eq.capitan || '',
        color_principal: eq.color_principal || '',
        color_secundario: eq.color_secundario || ''
      });

      // Jugadores
      this.jugadores.clear();
      (eq.jugadores || []).forEach((j: any) => this.agregarJugador(j));

      // Si no hay jugadores, deja 5 vacíos para que pueda agregar
      if (this.jugadores.length === 0) {
        for (let i = 0; i < 5; i++) this.agregarJugador();
      }

      this.cargando.set(false);
    },
    error: (err: any) => {
      this.cargando.set(false);
      this.errorMsg.set(err?.error?.msg || 'Error cargando equipo');
    }
  });
}

guardar(): void {
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    this.errorMsg.set('Completa los campos obligatorios');
    return;
  }

  const jugadoresValidos = this.jugadores.value.filter((j: any) => j.nombre?.trim());

  this.guardando.set(true);
  this.errorMsg.set('');

  const data: any = {
    ...this.form.value,
    torneo_id: this.torneoId,
    jugadores: jugadoresValidos
  };

  const request$ = this.esEdicion
    ? this.equiposService.actualizar(this.equipoId!, data)
    : this.equiposService.crear(data);

  request$.subscribe({
    next: () => {
      this.guardando.set(false);
      this.router.navigate(['/admin/torneos', this.torneoId]);
    },
    error: (err: any) => {
      this.guardando.set(false);
      this.errorMsg.set(err?.error?.msg || 'Error guardando equipo');
    }
  });
}
}