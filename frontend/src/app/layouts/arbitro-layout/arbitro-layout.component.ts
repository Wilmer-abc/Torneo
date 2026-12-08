import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent, MenuItem } from '../../components/sidebar/sidebar.component';

@Component({
    selector: 'app-arbitro-layout',
    standalone: true,
    imports: [CommonModule, RouterOutlet, SidebarComponent],
    templateUrl: './arbitro-layout.component.html',
    styleUrl: './arbitro-layout.component.css'
})

export class ArbitroLayoutComponent {

    menuItems: MenuItem[] = [];
    userName = ''   ;
    userRole = '';  
}