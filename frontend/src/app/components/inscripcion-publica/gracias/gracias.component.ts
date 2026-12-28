// gracias.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
@Component({
    selector: 'app-gracias',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="gracias-wrapper">
            <div class="gracias-card">
                <span class="icono">🎉</span>
                <h1>¡Inscripción enviada!</h1>
                <p>Tu equipo ha sido registrado exitosamente.</p>
                <p class="nota">El coordinador revisará tu solicitud y te contactará pronto.</p>
            </div>
        </div>
    `,
    styles: [`
        .gracias-wrapper {
            min-height: 100vh;
            background: linear-gradient(135deg, #0d47a1 0%, #1976d2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .gracias-card {
            background: #fff;
            border-radius: 20px;
            padding: 40px 30px;
            text-align: center;
            max-width: 400px;
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
        }
        .icono {
            font-size: 4rem;
            display: block;
            margin-bottom: 16px;
        }
        h1 {
            color: #0d47a1;
            margin: 0 0 12px;
        }
        p {
            color: #666;
            margin: 8px 0;
        }
        .nota {
            font-size: 0.85rem;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid #e0e0e0;
        }
    `]
})
export class GraciasComponent {}