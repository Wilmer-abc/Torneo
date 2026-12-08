import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HorariosService, HorarioDisponible } from '../../../../services/horarios.service';

@Component({
    selector: 'app-tab-horarios',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './tab-horarios.component.html',
    styleUrl: './tab-horarios.component.css'
})
export class TabHorariosComponent implements OnInit {

    @Input() torneoId!: number;

    horarios = signal<HorarioDisponible[]>([]);
    cargando = signal(true);
    mensaje = signal('');
    errorMsg = signal('');

    // Formulario para nuevo horario
    nuevoDia = signal('Sábado');
    nuevaHora = signal('08:00');
    nuevaCancha = signal('Principal');

    dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    horasBase = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];

    // Generador rápido
    modoRapido = signal(true);
    diasSeleccionados = signal<string[]>(['Sábado', 'Domingo']);
    horasSeleccionadas = signal<string[]>(['08:00', '10:00', '12:00']);

    constructor(private horariosService: HorariosService) {}

    ngOnInit(): void {
        if (this.torneoId) this.cargar();
    }

    cargar(): void {
        this.cargando.set(true);
        this.horariosService.listarPorTorneo(this.torneoId).subscribe({
            next: (data) => {
                this.horarios.set(data);
                this.cargando.set(false);
            },
            error: () => this.cargando.set(false)
        });
    }

    toggleDia(dia: string): void {
        const actuales = this.diasSeleccionados();
        if (actuales.includes(dia)) {
            this.diasSeleccionados.set(actuales.filter(d => d !== dia));
        } else {
            this.diasSeleccionados.set([...actuales, dia]);
        }
    }

    toggleHora(hora: string): void {
        const actuales = this.horasSeleccionadas();
        if (actuales.includes(hora)) {
            this.horasSeleccionadas.set(actuales.filter(h => h !== hora));
        } else {
            this.horasSeleccionadas.set([...actuales, hora]);
        }
    }

    generarRapido(): void {
        const dias = this.diasSeleccionados();
        const horas = this.horasSeleccionadas();

        if (dias.length === 0 || horas.length === 0) {
            this.errorMsg.set('Selecciona al menos un día y una hora');
            return;
        }

        const horarios: HorarioDisponible[] = [];
        dias.forEach(d => {
            horas.forEach(h => {
                horarios.push({
                    torneo_id: this.torneoId,
                    dia_semana: d,
                    hora: h,
                    cancha: this.nuevaCancha()
                });
            });
        });

        this.cargando.set(true);
        this.horariosService.crearLote(this.torneoId, horarios).subscribe({
            next: (resp) => {
                this.mensaje.set(`✅ ${resp.creados.length} horarios creados`);
                if (resp.errores?.length > 0) {
                    this.errorMsg.set(`${resp.errores.length} duplicados ignorados`);
                }
                setTimeout(() => { this.mensaje.set(''); this.errorMsg.set(''); }, 4000);
                this.cargar();
            },
            error: (err) => {
                this.cargando.set(false);
                this.errorMsg.set(err?.error?.msg || 'Error creando horarios');
            }
        });
    }

    agregarIndividual(): void {
        const data: HorarioDisponible = {
            torneo_id: this.torneoId,
            dia_semana: this.nuevoDia(),
            hora: this.nuevaHora(),
            cancha: this.nuevaCancha()
        };

        this.horariosService.crear(data).subscribe({
            next: () => {
                this.mensaje.set('✅ Horario agregado');
                setTimeout(() => this.mensaje.set(''), 3000);
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    eliminar(id: number): void {
        if (!confirm('¿Eliminar este horario?')) return;

        this.horariosService.eliminar(id).subscribe({
            next: () => {
                this.mensaje.set('Horario eliminado');
                setTimeout(() => this.mensaje.set(''), 2000);
                this.cargar();
            },
            error: (err) => this.errorMsg.set(err?.error?.msg || 'Error')
        });
    }

    agruparPorDia(): { [key: string]: HorarioDisponible[] } {
        const grupos: { [key: string]: HorarioDisponible[] } = {};
        this.horarios().forEach(h => {
            if (!grupos[h.dia_semana]) grupos[h.dia_semana] = [];
            grupos[h.dia_semana].push(h);
        });
        return grupos;
    }

    formatearHora(hora: string): string {
        return hora.substring(0, 5);
    }
}