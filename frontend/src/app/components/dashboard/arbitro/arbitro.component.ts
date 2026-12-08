import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { MenuItem } from '../../sidebar/sidebar.component';
import { UsuariosService, Usuario } from '../../../services/usuarios.service';

@Component({
    selector: 'app-arbitro',
    standalone: true,
    imports: [CommonModule],   // 👈 sin RouterOutlet
    templateUrl: './arbitro.component.html',
    styleUrl: './arbitro.component.css'
})
export class ArbitroComponent {}