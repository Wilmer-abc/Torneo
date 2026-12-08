import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface MenuItem {
    label: string;
    icon: string;
    ruta: string;
}

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, RouterLink, RouterLinkActive],
    templateUrl: './sidebar.component.html',
    styleUrl: './sidebar.component.css'
})
export class SidebarComponent {

    @Input() menuItems: MenuItem[] = [];
    @Input() userName: string = '';
    @Input() userRole: string = '';

    sidebarOpen = false;

    toggleSidebar(): void {
        this.sidebarOpen = !this.sidebarOpen;
    }

    logout(): void {
        sessionStorage.clear();
        window.location.href = '/login';
    }
}