import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { MenuItem, SidebarComponent } from '../../sidebar/sidebar.component';

@Component({
    selector: 'app-admin',
    standalone: true,
    imports: [CommonModule],  
    templateUrl: './admin.component.html',
    styleUrl: './admin.component.css'
})
export class AdminComponent {}